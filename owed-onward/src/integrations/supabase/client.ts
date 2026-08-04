/**
 * MongoDB-backed Supabase-compatible client.
 * Drop-in replacement for @supabase/supabase-js client.
 * Translates .from().select().eq().order() chains into REST API calls to our backend.
 */

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;
const API_BASE = `${BRIDGE_URL}/api/data`;
const AUTH_BASE = `${BRIDGE_URL}/api/glrs/auth`;

// Token management
let _token: string | null = localStorage.getItem('glrs_token');
let _user: any = null;
try { _user = JSON.parse(localStorage.getItem('glrs_user') || 'null'); } catch { _user = null; }

function setAuth(token: string | null, user: any = null) {
  _token = token;
  _user = user;
  if (token) {
    localStorage.setItem('glrs_token', token);
    if (user) localStorage.setItem('glrs_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('glrs_token');
    localStorage.removeItem('glrs_user');
  }
}

function getHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) h['Authorization'] = `Bearer ${_token}`;
  return h;
}

// Core tables with dedicated endpoints
const CORE_TABLES = ['cases', 'organizations', 'profiles'];

// Query builder that mimics Supabase PostgREST syntax
class QueryBuilder {
  private table: string;
  private filters: Array<{ field: string; op: string; value: any }> = [];
  private selectFields: string = '*';
  private orderField: string = 'created_at';
  private orderDir: 'asc' | 'desc' = 'desc';
  private limitVal: number = 1000;
  private singleMode: boolean = false;
  private countMode: boolean = false;
  private headMode: boolean = false;
  private method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET';
  private body: any = null;
  private matchFilters: Record<string, any> = {};
  private rangeStart: number = 0;
  private rangeEnd: number = 999;
  private orFilter: string = '';
  private inFilters: Array<{ field: string; values: any[] }> = [];
  private notFilters: Array<{ field: string; op: string; value: any }> = [];
  private neqFilters: Array<{ field: string; value: any }> = [];

  constructor(table: string) {
    this.table = table;
  }

  select(fields: string = '*', opts?: { count?: string; head?: boolean }) {
    // Strip Supabase join syntax — our MongoDB client doesn't support joins
    this.selectFields = fields.replace(/,?\s*\w+!?\w*\([^)]*\)/g, '').replace(/,\s*$/, '').trim() || '*';
    // Only set to GET if not already doing a write operation (insert/update/delete)
    if (this.method === 'GET') {
      this.method = 'GET';
    }
    // For insert().select() pattern — keep POST, the select just means "return data"
    if (opts?.count) this.countMode = true;
    if (opts?.head) this.headMode = true;
    return this;
  }

  insert(data: any | any[]) {
    this.method = 'POST';
    this.body = Array.isArray(data) ? data : data;
    return this;
  }

  update(data: any) {
    this.method = 'PATCH';
    this.body = data;
    return this;
  }

  upsert(data: any) {
    this.method = 'POST';
    this.body = data;
    return this;
  }

  delete() {
    this.method = 'DELETE';
    return this;
  }

  eq(field: string, value: any) {
    this.filters.push({ field, op: 'eq', value });
    this.matchFilters[field] = value;
    return this;
  }

  neq(field: string, value: any) {
    this.neqFilters.push({ field, value });
    return this;
  }

  gt(field: string, value: any) {
    this.filters.push({ field, op: 'gt', value });
    return this;
  }

  gte(field: string, value: any) {
    this.filters.push({ field, op: 'gte', value });
    return this;
  }

  lt(field: string, value: any) {
    this.filters.push({ field, op: 'lt', value });
    return this;
  }

  lte(field: string, value: any) {
    this.filters.push({ field, op: 'lte', value });
    return this;
  }

  in(field: string, values: any[]) {
    this.inFilters.push({ field, values });
    return this;
  }

  not(field: string, op: string, value: any) {
    this.notFilters.push({ field, op, value });
    return this;
  }

  is(field: string, value: any) {
    if (value === null) {
      this.filters.push({ field, op: 'is_null', value: true });
    }
    return this;
  }

  or(filter: string) {
    this.orFilter = filter;
    return this;
  }

  ilike(field: string, pattern: string) {
    this.filters.push({ field, op: 'ilike', value: pattern });
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this.orderField = field;
    this.orderDir = opts?.ascending === true ? 'asc' : (opts?.ascending === false ? 'desc' : 'desc');
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  range(start: number, end: number) {
    this.rangeStart = start;
    this.rangeEnd = end;
    this.limitVal = end - start + 1;
    return this;
  }

  single() {
    this.singleMode = true;
    this.limitVal = 1;
    return this;
  }

  maybeSingle() {
    this.singleMode = true;
    this.limitVal = 1;
    return this;
  }

  async then(resolve: (value: any) => void, reject?: (reason: any) => void) {
    try {
      const result = await this.execute();
      resolve(result);
    } catch (e) {
      if (reject) reject(e);
      else resolve({ data: null, error: e, count: 0 });
    }
  }

  private async execute(): Promise<{ data: any; error: any; count?: number }> {
    try {
      if (this.method === 'GET') {
        return await this.executeGet();
      } else if (this.method === 'POST') {
        return await this.executePost();
      } else if (this.method === 'PATCH') {
        return await this.executePatch();
      } else if (this.method === 'DELETE') {
        return await this.executeDelete();
      }
      return { data: null, error: 'Unknown method' };
    } catch (e: any) {
      console.error(`DB Error [${this.table}]:`, e);
      return { data: null, error: e };
    }
  }

  private async executeGet() {
    // Build query params
    const params = new URLSearchParams();
    params.set('limit', String(this.limitVal));
    params.set('sort_by', this.orderField);
    params.set('sort_dir', this.orderDir === 'asc' ? '1' : '-1');

    // Add filters
    for (const f of this.filters) {
      if (f.op === 'eq') params.set(f.field, f.value);
    }
    for (const f of this.inFilters) {
      params.set(`${f.field}__in`, f.values.join(','));
    }

    // Determine endpoint
    let url: string;
    if (this.table === 'cases' && this.matchFilters['id']) {
      url = `${API_BASE}/cases/${this.matchFilters['id']}`;
    } else if (this.table === 'cases') {
      const status = this.matchFilters['status'] || (this.inFilters.find(f => f.field === 'status')?.values.join(','));
      const org = this.matchFilters['organization_id'];
      url = `${API_BASE}/cases?limit=${this.limitVal}${status ? `&status=${status}` : ''}${org ? `&org_id=${org}` : ''}`;
    } else if (this.table === 'organizations' && this.matchFilters['id']) {
      url = `${API_BASE}/organizations/${this.matchFilters['id']}`;
    } else if (this.table === 'organizations') {
      url = `${API_BASE}/organizations?limit=${this.limitVal}`;
    } else if (this.table === 'profiles' && this.matchFilters['id']) {
      url = `${API_BASE}/profiles/${this.matchFilters['id']}`;
    } else {
      // Generic collection — pass ALL eq filters as query params
      const params = new URLSearchParams();
      params.set('limit', String(this.limitVal));
      params.set('sort_by', this.orderField);
      params.set('sort_dir', this.orderDir === 'asc' ? '1' : '-1');
      for (const [key, value] of Object.entries(this.matchFilters)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
      }
      for (const f of this.inFilters) {
        params.set(`${f.field}__in`, f.values.join(','));
      }
      url = `${API_BASE}/collection/${this.table}?${params.toString()}`;
    }

    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) return { data: null, error: `HTTP ${res.status}`, count: 0 };
    const json = await res.json();

    // Normalize response — order matters! Check specific keys before generic ones
    let data: any;
    if (json.organization && this.table === 'organizations') data = json.organization;
    else if (json.cases && this.table === 'cases') data = json.cases;
    else if (json.organizations) data = json.organizations;
    else if (json.cases) data = json.cases;
    else if (json.data) data = json.data;
    else if (json.organization) data = json.organization;
    else if (json.id && !json.data) data = json; // single doc from create endpoint
    else if (Array.isArray(json)) data = json;
    else data = json;

    // Apply client-side filters that the API doesn't handle
    if (Array.isArray(data)) {
      for (const f of this.inFilters) {
        data = data.filter((d: any) => f.values.includes(d[f.field]));
      }
      for (const f of this.neqFilters) {
        data = data.filter((d: any) => d[f.field] !== f.value);
      }
      for (const f of this.notFilters) {
        if (f.op === 'is' && f.value === null) {
          data = data.filter((d: any) => d[f.field] != null);
        }
      }
      for (const f of this.filters) {
        if (f.op === 'gt') data = data.filter((d: any) => d[f.field] > f.value);
        if (f.op === 'gte') data = data.filter((d: any) => d[f.field] >= f.value);
        if (f.op === 'lt') data = data.filter((d: any) => d[f.field] < f.value);
        if (f.op === 'lte') data = data.filter((d: any) => d[f.field] <= f.value);
        if (f.op === 'ilike') {
          const pattern = f.value.replace(/%/g, '').toLowerCase();
          data = data.filter((d: any) => String(d[f.field] || '').toLowerCase().includes(pattern));
        }
      }
    }

    if (this.headMode) {
      const count = Array.isArray(data) ? data.length : (json.total || 0);
      return { data: null, error: null, count };
    }

    if (this.singleMode) {
      if (Array.isArray(data)) data = data[0] || null;
      return { data, error: data ? null : { code: 'PGRST116', message: 'not found' }, count: data ? 1 : 0 };
    }

    return { data: Array.isArray(data) ? data : [data], error: null, count: json.total || (Array.isArray(data) ? data.length : 1) };
  }

  private async executePost() {
    const items = Array.isArray(this.body) ? this.body : [this.body];
    const results: any[] = [];

    for (const item of items) {
      let url: string;
      if (this.table === 'cases') url = `${API_BASE}/cases`;
      else if (this.table === 'organizations') url = `${API_BASE}/organizations`;
      else url = `${API_BASE}/collection/${this.table}`;

      const res = await fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(item) });
      if (res.ok) {
        const json = await res.json();
        results.push({ ...item, id: json.id || item.id });
      }
    }

    return { data: results.length === 1 ? results[0] : results, error: null };
  }

  private async executePatch() {
    // Find the ID from filters
    const idFilter = this.filters.find(f => f.field === 'id' && f.op === 'eq');
    const id = idFilter?.value;

    if (!id) {
      // Bulk update by filters — update each matching doc
      const getResult = await new QueryBuilder(this.table).select().eq(
        this.filters[0]?.field || 'id', this.filters[0]?.value || ''
      ).execute();
      
      if (getResult.data && Array.isArray(getResult.data)) {
        for (const doc of getResult.data) {
          if (doc.id) {
            const url = this.table === 'cases' ? `${API_BASE}/cases/${doc.id}`
              : this.table === 'organizations' ? `${API_BASE}/organizations/${doc.id}`
              : `${API_BASE}/collection/${this.table}/${doc.id}`;
            await fetch(url, { method: 'PATCH', headers: getHeaders(), body: JSON.stringify(this.body) });
          }
        }
      }
      return { data: this.body, error: null };
    }

    let url: string;
    if (this.table === 'cases') url = `${API_BASE}/cases/${id}`;
    else if (this.table === 'organizations') url = `${API_BASE}/organizations/${id}`;
    else if (this.table === 'profiles') url = `${API_BASE}/profiles/${id}`;
    else url = `${API_BASE}/collection/${this.table}/${id}`;

    const res = await fetch(url, { method: 'PATCH', headers: getHeaders(), body: JSON.stringify(this.body) });
    return { data: this.body, error: res.ok ? null : `HTTP ${res.status}` };
  }

  private async executeDelete() {
    const idFilter = this.filters.find(f => f.field === 'id' && f.op === 'eq');
    const id = idFilter?.value;
    if (!id) {
      // Delete by other filters
      const caseIdFilter = this.filters.find(f => f.field === 'case_id' && f.op === 'eq');
      if (caseIdFilter) {
        // Get all matching docs and delete them
        const getResult = await new QueryBuilder(this.table).select().eq('case_id', caseIdFilter.value).execute();
        if (getResult.data && Array.isArray(getResult.data)) {
          for (const doc of getResult.data) {
            if (doc.id) {
              await fetch(`${API_BASE}/collection/${this.table}/${doc.id}`, { method: 'DELETE', headers: getHeaders() });
            }
          }
        }
      }
      return { data: null, error: null };
    }

    const url = this.table === 'cases' ? `${API_BASE}/cases/${id}` : `${API_BASE}/collection/${this.table}/${id}`;
    await fetch(url, { method: 'DELETE', headers: getHeaders() });
    return { data: null, error: null };
  }
}

// Auth compatibility layer
const authHandlers: Array<(event: string, session: any) => void> = [];

const auth = {
  async getUser() {
    if (!_token) return { data: { user: null }, error: null };
    try {
      const res = await fetch(`${AUTH_BASE}/me`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        const user = { id: data.user?.id, email: data.user?.email, user_metadata: data.user };
        _user = user;
        return { data: { user }, error: null };
      }
    } catch {}
    return { data: { user: _user || null }, error: null };
  },

  async getSession() {
    if (!_token) return { data: { session: null }, error: null };
    return { data: { session: { access_token: _token, user: _user } }, error: null };
  },

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      const res = await fetch(`${AUTH_BASE}/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const data = await res.json();
        setAuth(data.token, { id: data.user.id, email: data.user.email, user_metadata: data.user });
        authHandlers.forEach(h => h('SIGNED_IN', { access_token: data.token, user: _user }));
        return { data: { user: _user, session: { access_token: data.token } }, error: null };
      }
      const err = await res.json();
      return { data: { user: null }, error: { message: err.detail || 'Login failed' } };
    } catch (e: any) {
      return { data: { user: null }, error: { message: e.message } };
    }
  },

  async signUp({ email, password, options }: { email: string; password: string; options?: any }) {
    try {
      const res = await fetch(`${AUTH_BASE}/signup`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, full_name: options?.data?.full_name || email.split('@')[0], role: 'creditor' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAuth(data.token, { id: data.user.id, email: data.user.email, user_metadata: data.user });
        authHandlers.forEach(h => h('SIGNED_IN', { access_token: data.token, user: _user }));
        return { data: { user: _user, session: { access_token: data.token } }, error: null };
      }
      const err = await res.json();
      return { data: { user: null }, error: { message: err.detail || 'Signup failed' } };
    } catch (e: any) {
      return { data: { user: null }, error: { message: e.message } };
    }
  },

  async signOut() {
    try { await fetch(`${AUTH_BASE}/logout`, { method: 'POST', headers: getHeaders() }); } catch {}
    setAuth(null);
    authHandlers.forEach(h => h('SIGNED_OUT', null));
    return { error: null };
  },

  async updateUser(updates: any) {
    // Update profile
    if (_user?.id) {
      await fetch(`${API_BASE}/profiles/${_user.id}`, {
        method: 'PATCH', headers: getHeaders(), body: JSON.stringify(updates.data || updates),
      });
    }
    return { data: { user: _user }, error: null };
  },

  async resetPasswordForEmail(email: string) {
    await fetch(`${AUTH_BASE}/reset-password?email=${email}`, { method: 'POST' });
    return { data: {}, error: null };
  },

  async setSession(session: any) {
    if (session?.access_token) setAuth(session.access_token);
    return { data: { session }, error: null };
  },

  onAuthStateChange(callback: (event: string, session: any) => void) {
    authHandlers.push(callback);
    // Emit initial state
    if (_token) {
      callback('INITIAL_SESSION', { access_token: _token, user: _user });
    }
    return { data: { subscription: { unsubscribe: () => {} } } };
  },
};

// Storage compatibility (local file upload via our backend)
const storage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File | Blob) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('path', path);
        try {
          const res = await fetch(`${API_BASE}/storage/upload/${bucket}`, {
            method: 'POST', headers: _token ? { 'Authorization': `Bearer ${_token}` } : {},
            body: formData,
          });
          if (res.ok) return { data: { path }, error: null };
          return { data: null, error: { message: 'Upload failed' } };
        } catch (e: any) {
          return { data: null, error: { message: e.message } };
        }
      },
      getPublicUrl(path: string) {
        return { data: { publicUrl: `${BRIDGE_URL}/api/data/storage/download/${bucket}/${path}` } };
      },
      async createSignedUrl(path: string, expiresIn: number = 3600) {
        try {
          const res = await fetch(`${BRIDGE_URL}/api/data/storage/url/${bucket}/${path}`);
          if (res.ok) {
            const data = await res.json();
            return { data: { signedUrl: data.signedUrl }, error: null };
          }
          return { data: null, error: { message: 'Failed to get URL' } };
        } catch (e: any) {
          return { data: null, error: { message: e.message } };
        }
      },
      async download(path: string) {
        try {
          const res = await fetch(`${BRIDGE_URL}/api/data/storage/download/${bucket}/${path}`);
          if (res.ok) {
            const blob = await res.blob();
            return { data: blob, error: null };
          }
          return { data: null, error: { message: 'Download failed' } };
        } catch (e: any) {
          return { data: null, error: { message: e.message } };
        }
      },
      async remove(paths: string[]) {
        return { data: null, error: null };
      },
      async list(prefix: string = '') {
        return { data: [], error: null };
      },
    };
  },
};

// Edge functions compatibility
const functions = {
  async invoke(name: string, opts?: { body?: any }) {
    // Route to our backend APIs
    const routeMap: Record<string, string> = {
      // Document generation
      'generate-document': '/api/data/collection/documents',
      'generate-assignment-contract': '/api/glrs/enforcement/generate-package',
      'generate-acknowledgment-contract': '/api/glrs/enforcement/generate-package',
      // Financial
      'calculate-commission/': '/api/data/calculate-commission',
      'calculate-commission': '/api/data/calculate-commission',
      'process-payment': '/api/data/collection/payments',
      'finalize-payout': '/api/data/collection/payouts',
      'generate-1099': '/api/data/collection/documents',
      // Notifications & emails — route to email queue
      'send-notification': '/api/data/email/queue',
      'send-lead-invitation': '/api/data/email/queue',
      'send-partner-invitation': '/api/data/email/queue',
      'send-team-invitation': '/api/data/email/queue',
      'send-client-reminder': '/api/data/email/queue',
      'send-case-notification': '/api/data/email/queue',
      'send-archive-notification': '/api/data/email/queue',
      'send-partner-reminder': '/api/data/email/queue',
      'trigger-notifications': '/api/data/email/queue',
      // Intelligence & scoring
      'score-candidate': '/api/glrs/enforcement-readiness',
      'calculate-verification-score': '/api/glrs/enforcement-readiness',
      'generate-debtor-predictions': '/api/glrs/intelligence/gap-analysis',
      'intelligence-analyzer': '/api/glrs/intelligence/gap-analysis',
      'recommend-enforcement': '/api/glrs/strategy/recommend',
      // OSINT
      'osint-photo-analysis': '/api/glrs/intelligence/unified-profile',
      'osint-address-search': '/api/glrs/intelligence/unified-profile',
      'osint-employment-search': '/api/glrs/intelligence/unified-profile',
      'osint-social-search': '/api/glrs/intelligence/unified-profile',
      'run-full-investigation': '/api/glrs/intelligence/unified-profile',
      'run-tracers-search': '/api/glrs/intelligence/unified-profile',
      // Partner & lead
      'verify-partner-application': '/api/data/collection/partner_applications',
      'track-referral': '/api/data/collection/partner_referrals',
      'submit-lead': '/api/data/collection/leads',
      // Court & address
      'lookup-court-sheriff': '/api/glrs/workflow/court-links',
      'validate-address': '/api/data/collection/debtor_profiles',
      // Campaigns & sweeps
      'process-letter-campaigns': '/api/data/collection/letter_campaigns',
      'weekly-reverification-sweep': '/api/data/collection/debtor_verification_scores',
      // Security & settings
      'get-api-secrets-status': '/api/data/collection/system_settings',
      'update-api-secret': '/api/data/collection/system_settings',
      'generate-otp': '/api/data/collection/mfa_secrets',
      'verify-otp': '/api/data/collection/mfa_secrets',
      // Public
      'public-calculator': '/api/data/calculator/interest',
      'chatbot': '/api/bridge/chat',
      'test-google-pse': '/api/data/collection/system_settings',
    };

    const endpoint = routeMap[name] || `/api/data/collection/${name}`;
    try {
      const res = await fetch(`${BRIDGE_URL}${endpoint}`, {
        method: 'POST', headers: getHeaders(), body: JSON.stringify(opts?.body || {}),
      });
      if (res.ok) {
        const data = await res.json();
        // Transform responses for edge function compatibility
        if (data.ok && !data.success) {
          data.success = true;
        }
        return { data, error: null };
      }
      const err = await res.text();
      return { data: null, error: { message: err } };
    } catch (e: any) {
      return { data: null, error: { message: e.message } };
    }
  },
};

// Channel/Realtime compatibility (polling-based)
function channel(name: string) {
  return {
    on(event: string, schema: any, callback: (payload: any) => void) {
      // Polling could be added here — for now, no-op
      return this;
    },
    subscribe(callback?: (status: string) => void) {
      if (callback) callback('SUBSCRIBED');
      return this;
    },
    unsubscribe() {},
  };
}

// The main client object — drop-in replacement for supabase
export const supabase = {
  from(table: string) {
    return new QueryBuilder(table);
  },
  auth,
  storage,
  functions,
  channel,
  removeChannel(ch: any) {},
};
