import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { 
  Scale, 
  Percent, 
  AlertTriangle, 
  Building2,
  FileText,
  Landmark,
  Calendar,
  Search,
  Phone,
  MapPin,
  ExternalLink,
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  ChevronDown,
  Gavel,
  FolderOpen,
  Eye,
  Download,
  StickyNote,
  ScrollText,
  Users,
  Pencil,
  Save,
  X,
  Clock
} from "lucide-react";
import { getStateConfig } from "@/lib/stateConfig";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ClientDocument {
  id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  created_at: string;
}

interface JudgmentJurisdictionPanelProps {
  caseData: {
    id: string;
    court_name?: string;
    court_case_number?: string;
    judgment_county?: string;
    debtor_county?: string;
    original_judgment_amount: number;
    judgment_date: string;
    judgment_state: string;
    judgment_expires_at?: string;
    written_interest_clause_text?: string;
  };
  interestCalc?: {
    annual_rate: number | null;
    calculated_interest: number;
  };
  intelligenceLeads?: any[];
  onRolodexSaved?: () => void;
  onLookupComplete?: () => void;
  onCaseUpdated?: () => void;
  clientNotes?: string;
  screeningNotes?: string;
  clientDocuments?: ClientDocument[];
  onViewDocument?: (doc: ClientDocument) => void;
  onDownloadDocument?: (filePath: string, fileName: string) => void;
}

export function JudgmentJurisdictionPanel({ 
  caseData,
  interestCalc,
  intelligenceLeads,
  onRolodexSaved,
  onLookupComplete,
  onCaseUpdated,
  clientNotes,
  screeningNotes,
  clientDocuments = [],
  onViewDocument,
  onDownloadDocument
}: JudgmentJurisdictionPanelProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [interestClauseOpen, setInterestClauseOpen] = useState(false);
  const [lookingUpCourt, setLookingUpCourt] = useState(false);
  const [lookingUpSheriff, setLookingUpSheriff] = useState(false);
  const [lookingUpClerk, setLookingUpClerk] = useState(false);
  const [savingCourt, setSavingCourt] = useState(false);
  const [savingSheriff, setSavingSheriff] = useState(false);
  const [savingClerk, setSavingClerk] = useState(false);
  const [courtSavedToRolodex, setCourtSavedToRolodex] = useState(false);
  const [sheriffSavedToRolodex, setSheriffSavedToRolodex] = useState(false);
  const [clerkSavedToRolodex, setClerkSavedToRolodex] = useState(false);
  
  // County editing state
  const [editingCounty, setEditingCounty] = useState(false);
  const [countyInput, setCountyInput] = useState(caseData.judgment_county || caseData.debtor_county || '');
  const [savingCounty, setSavingCounty] = useState(false);

  const stateConfig = getStateConfig(caseData.judgment_state);
  const county = caseData.judgment_county || caseData.debtor_county;
  
  // Save county to the case
  const handleSaveCounty = async () => {
    if (!countyInput.trim()) {
      toast.error("Please enter a county name");
      return;
    }
    setSavingCounty(true);
    try {
      const { error } = await supabase
        .from('cases')
        .update({ judgment_county: countyInput.trim() })
        .eq('id', caseData.id);
      
      if (error) throw error;
      
      toast.success("County saved successfully");
      setEditingCounty(false);
      onCaseUpdated?.();
    } catch (error: any) {
      console.error('Error saving county:', error);
      toast.error(error.message || "Failed to save county");
    } finally {
      setSavingCounty(false);
    }
  };
  
  // Get court, sheriff, and clerk leads
  const courtLeads = intelligenceLeads?.filter(l => l.lead_type === "court_info") || [];
  const sheriffLeads = intelligenceLeads?.filter(l => l.lead_type === "sheriff_info") || [];
  const clerkLeads = intelligenceLeads?.filter(l => l.lead_type === "clerk_info") || [];

  // Live updating clock for interest calculations
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  // Update every minute to keep interest calculations current
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  // Calculate interest values with live updating time
  const judgmentDateObj = new Date(caseData.judgment_date);
  const expirationDate = caseData.judgment_expires_at ? new Date(caseData.judgment_expires_at) : null;
  const daysUntilExpiration = expirationDate 
    ? Math.ceil((expirationDate.getTime() - currentTime) / (1000 * 60 * 60 * 24))
    : null;
  const renewalWarning = daysUntilExpiration !== null && daysUntilExpiration < 365;
  
  // Calculate days, hours, minutes since judgment for precise tracking
  const msFromJudgment = currentTime - judgmentDateObj.getTime();
  const daysSinceJudgment = Math.floor(msFromJudgment / (1000 * 60 * 60 * 24));
  const hoursSinceJudgment = Math.floor((msFromJudgment % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutesSinceJudgment = Math.floor((msFromJudgment % (1000 * 60 * 60)) / (1000 * 60));

  const displayInterestRate = interestCalc?.annual_rate ?? (
    stateConfig && typeof stateConfig.interestRateNumeric === 'number' 
      ? stateConfig.interestRateNumeric * 100 
      : 5.0
  );

  // Calculate interest based on exact time elapsed (not just days)
  const exactDaysFraction = msFromJudgment / (1000 * 60 * 60 * 24);
  const estimatedInterest = interestCalc?.calculated_interest ?? (
    caseData.original_judgment_amount * (displayInterestRate / 100 / 365) * exactDaysFraction
  );

  const totalDue = caseData.original_judgment_amount + estimatedInterest;

  // Individual lookup functions
  const handleLookupCourt = async () => {
    if (!county || !caseData.judgment_state) {
      toast.error("County and state required for lookup");
      return;
    }
    setLookingUpCourt(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { 
          case_id: caseData.id, 
          county, 
          state: caseData.judgment_state, 
          user_id: user.user?.id,
          lookup_type: 'court'
        }
      });
      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);
      toast.success("Court lookup complete");
      onLookupComplete?.();
    } catch (error: any) {
      console.error('Court lookup error:', error);
      toast.error(error.message || "Failed to lookup court info");
    } finally {
      setLookingUpCourt(false);
    }
  };

  const handleLookupSheriff = async () => {
    if (!county || !caseData.judgment_state) {
      toast.error("County and state required for lookup");
      return;
    }
    setLookingUpSheriff(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { 
          case_id: caseData.id, 
          county, 
          state: caseData.judgment_state, 
          user_id: user.user?.id,
          lookup_type: 'sheriff'
        }
      });
      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);
      toast.success("Sheriff lookup complete");
      onLookupComplete?.();
    } catch (error: any) {
      console.error('Sheriff lookup error:', error);
      toast.error(error.message || "Failed to lookup sheriff info");
    } finally {
      setLookingUpSheriff(false);
    }
  };

  const handleLookupClerk = async () => {
    if (!county || !caseData.judgment_state) {
      toast.error("County and state required for lookup");
      return;
    }
    setLookingUpClerk(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { 
          case_id: caseData.id, 
          county, 
          state: caseData.judgment_state, 
          user_id: user.user?.id,
          lookup_type: 'clerk'
        }
      });
      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);
      toast.success("Clerk of Courts lookup complete");
      onLookupComplete?.();
    } catch (error: any) {
      console.error('Clerk lookup error:', error);
      toast.error(error.message || "Failed to lookup clerk info");
    } finally {
      setLookingUpClerk(false);
    }
  };

  // Save to Rolodex
  const saveToRolodex = async (type: 'court' | 'sheriff' | 'clerk') => {
    if (!caseData.id) {
      toast.error("Case ID is required to save to Rolodex");
      return;
    }
    if (!county) {
      toast.error("County is required to save to Rolodex - please add county information to the case");
      return;
    }
    if (!caseData.judgment_state) {
      toast.error("State is required to save to Rolodex");
      return;
    }

    const setters = {
      court: { saving: setSavingCourt, saved: setCourtSavedToRolodex, lead: courtLeads[0] },
      sheriff: { saving: setSavingSheriff, saved: setSheriffSavedToRolodex, lead: sheriffLeads[0] },
      clerk: { saving: setSavingClerk, saved: setClerkSavedToRolodex, lead: clerkLeads[0] }
    };

    const { saving, saved, lead } = setters[type];
    
    if (!lead) {
      toast.error(`No ${type} information to save`);
      return;
    }

    saving(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      
      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { 
          case_id: caseData.id, 
          county, 
          state: caseData.judgment_state, 
          user_id: user.user?.id,
          save_to_rolodex: true,
          save_type: type
        }
      });

      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);

      saved(true);
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} saved to Rolodex`);
      onRolodexSaved?.();
    } catch (error: any) {
      console.error('Error saving to Rolodex:', error);
      toast.error(error.message || `Failed to save ${type} to Rolodex`);
    } finally {
      saving(false);
    }
  };

  if (!stateConfig) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Unknown State</AlertTitle>
        <AlertDescription>
          State "{caseData.judgment_state}" is not in our supported states (MI, IN, IL, WI, MN).
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Renewal Warning Alert */}
      {renewalWarning && (
        <Alert variant="destructive" className="border-orange-500 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertTitle className="text-orange-800">Judgment Renewal Required</AlertTitle>
          <AlertDescription className="text-orange-700">
            This judgment expires in {daysUntilExpiration} days ({expirationDate?.toLocaleDateString()}).
            File for renewal to maintain enforceability.
          </AlertDescription>
        </Alert>
      )}

      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Gavel className="h-5 w-5 text-primary" />
              Judgment & Jurisdiction
            </CardTitle>
            <div className="flex items-center gap-2 text-sm">
              {caseData.court_case_number && (
                <Badge variant="outline">Case #{caseData.court_case_number}</Badge>
              )}
              {editingCounty ? (
                <div className="flex items-center gap-1">
                  <Input
                    value={countyInput}
                    onChange={(e) => setCountyInput(e.target.value)}
                    placeholder="Enter county"
                    className="h-7 w-32 text-xs"
                    autoFocus
                  />
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-7 w-7 p-0"
                    onClick={handleSaveCounty}
                    disabled={savingCounty}
                  >
                    {savingCounty ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3 text-green-600" />}
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-7 w-7 p-0"
                    onClick={() => {
                      setEditingCounty(false);
                      setCountyInput(county || '');
                    }}
                  >
                    <X className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ) : (
                <Badge 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 flex items-center gap-1"
                  onClick={() => setEditingCounty(true)}
                  title="Click to edit county"
                >
                  {county ? `${county} County` : 'No County'}, {caseData.judgment_state}
                  <Pencil className="h-3 w-3 ml-1 opacity-50" />
                </Badge>
              )}
            </div>
          </div>
          {caseData.court_name && (
            <p className="text-sm text-muted-foreground mt-1">{caseData.court_name}</p>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Main Financial Grid */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 p-4 bg-primary/5 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Judgment Amount</p>
              <p className="text-lg font-bold">
                ${(caseData.original_judgment_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Judgment Date</p>
              <p className="text-lg font-bold">{judgmentDateObj.toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Rate</p>
                <p className="text-lg font-bold text-primary">{displayInterestRate?.toFixed(2)}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Days Elapsed</p>
                <p className="text-lg font-bold">{daysSinceJudgment.toLocaleString()}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                Interest Accrued
                <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" title="Live updating" />
              </p>
              <p className="text-lg font-bold text-green-600">
                ${estimatedInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                Total Due
                <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" title="Live updating" />
              </p>
              <p className="text-lg font-bold">
                ${totalDue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Expiration Warning inline */}
          {expirationDate && (
            <div className="flex items-center justify-between text-sm p-2 bg-muted/30 rounded">
              <span className="text-muted-foreground">Judgment Expires:</span>
              <span className={`font-medium ${renewalWarning ? 'text-orange-600' : ''}`}>
                {expirationDate.toLocaleDateString()} ({daysUntilExpiration} days)
              </span>
            </div>
          )}

          {/* Collapsible Submission Info Sections */}
          <div className="space-y-2 border-t pt-4">
            {/* Written Interest Clause Collapsible */}
            {caseData.written_interest_clause_text && (
              <Collapsible open={interestClauseOpen} onOpenChange={setInterestClauseOpen}>
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between cursor-pointer p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                    <span className="font-medium text-sm flex items-center gap-2">
                      <ScrollText className="h-4 w-4 text-primary" />
                      Written Interest Clause
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${interestClauseOpen ? "rotate-180" : ""}`} />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2">
                  <div className="p-3 bg-background border rounded-lg">
                    <p className="text-sm">{caseData.written_interest_clause_text}</p>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Case Notes Collapsible */}
            <Collapsible open={notesOpen} onOpenChange={setNotesOpen}>
              <CollapsibleTrigger asChild>
                <div className="flex items-center justify-between cursor-pointer p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                  <span className="font-medium text-sm flex items-center gap-2">
                    <StickyNote className="h-4 w-4 text-primary" />
                    Case Notes
                    {(clientNotes || screeningNotes) && (
                      <Badge variant="secondary" className="text-xs ml-1">
                        {(clientNotes ? 1 : 0) + (screeningNotes ? 1 : 0)}
                      </Badge>
                    )}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${notesOpen ? "rotate-180" : ""}`} />
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2">
                {(clientNotes || screeningNotes) ? (
                  <div className="space-y-2">
                    {clientNotes && (
                      <div className="p-3 bg-background border rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">Client Notes</p>
                        <p className="text-sm whitespace-pre-wrap">{clientNotes}</p>
                      </div>
                    )}
                    {screeningNotes && (
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-xs text-yellow-800 font-medium mb-1">Screening Notes</p>
                        <p className="text-sm whitespace-pre-wrap">{screeningNotes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground p-3">No notes on file</p>
                )}
              </CollapsibleContent>
            </Collapsible>

            {/* Client Documents Collapsible */}
            <Collapsible open={docsOpen} onOpenChange={setDocsOpen}>
              <CollapsibleTrigger asChild>
                <div className="flex items-center justify-between cursor-pointer p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                  <span className="font-medium text-sm flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-primary" />
                    Client Submitted Documents
                    {clientDocuments.length > 0 && (
                      <Badge variant="secondary" className="text-xs ml-1">{clientDocuments.length}</Badge>
                    )}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${docsOpen ? "rotate-180" : ""}`} />
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2">
                {clientDocuments.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {clientDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 bg-background border rounded-lg">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{doc.file_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(doc.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {onViewDocument && (
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onViewDocument(doc)}>
                              <Eye className="h-3 w-3" />
                            </Button>
                          )}
                          {onDownloadDocument && (
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onDownloadDocument(doc.file_path, doc.file_name)}>
                              <Download className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-4 text-center text-muted-foreground p-3">
                    <FolderOpen className="h-8 w-8 mb-1 opacity-50" />
                    <p className="text-sm">No documents uploaded by client</p>
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Court, Sheriff & Clerk Section - Three Separate Boxes */}
          <div className="border-t pt-4">
            <h4 className="font-medium text-sm flex items-center gap-2 mb-3">
              <Building2 className="h-4 w-4" />
              Court, Sheriff & Clerk of Courts
              {county && <Badge variant="outline" className="text-xs ml-2">{county} County, {caseData.judgment_state}</Badge>}
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Court Box */}
              <div className="p-3 bg-muted/40 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm flex items-center gap-1">
                    <Landmark className="h-4 w-4 text-primary" /> Court
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleLookupCourt}
                    disabled={lookingUpCourt || !county}
                    className="h-7 px-2 text-xs"
                    title={!county ? "County required for lookup" : ""}
                  >
                    {lookingUpCourt ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Search className="h-3 w-3 mr-1" />
                    )}
                    {courtLeads.length > 0 ? 'Re-Search' : 'Search'}
                  </Button>
                </div>
                {courtLeads.length > 0 ? (
                  <>
                    {(() => {
                      const data = courtLeads[0]?.data as any;
                      return (
                        <>
                          <p className="font-medium text-sm">{data?.name || 'Unknown Court'}</p>
                          {data?.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="h-3 w-3" />{data.address}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            {data?.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{data.phone}</span>}
                            {data?.website && (
                              <a href={data.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                                <ExternalLink className="h-3 w-3" />Web
                              </a>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t">
                            <Badge variant="outline" className="text-xs">{Math.round((courtLeads[0].confidence_score || 0) * 100)}%</Badge>
                            {courtSavedToRolodex ? (
                              <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Saved</span>
                            ) : (
                              <Button size="sm" variant="ghost" onClick={() => saveToRolodex('court')} disabled={savingCourt || !county} className="h-6 px-2 text-xs">
                                {savingCourt ? <Loader2 className="h-3 w-3 animate-spin" /> : <><BookmarkPlus className="h-3 w-3 mr-1" />Save to Rolodex</>}
                              </Button>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">{county ? 'Click Search to find court info' : 'Enter county to enable search'}</p>
                )}
              </div>

              {/* Sheriff Box */}
              <div className="p-3 bg-muted/40 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm flex items-center gap-1">
                    <Scale className="h-4 w-4 text-primary" /> Sheriff
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleLookupSheriff}
                    disabled={lookingUpSheriff || !county}
                    className="h-7 px-2 text-xs"
                    title={!county ? "County required for lookup" : ""}
                  >
                    {lookingUpSheriff ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Search className="h-3 w-3 mr-1" />
                    )}
                    {sheriffLeads.length > 0 ? 'Re-Search' : 'Search'}
                  </Button>
                </div>
                {sheriffLeads.length > 0 ? (
                  <>
                    {(() => {
                      const data = sheriffLeads[0]?.data as any;
                      return (
                        <>
                          <p className="font-medium text-sm">{data?.department_name || data?.name || 'Unknown Sheriff'}</p>
                          {data?.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="h-3 w-3" />{data.address}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            {data?.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{data.phone}</span>}
                            {data?.website && (
                              <a href={data.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                                <ExternalLink className="h-3 w-3" />Web
                              </a>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t">
                            <Badge variant="outline" className="text-xs">{Math.round((sheriffLeads[0].confidence_score || 0) * 100)}%</Badge>
                            {sheriffSavedToRolodex ? (
                              <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Saved</span>
                            ) : (
                              <Button size="sm" variant="ghost" onClick={() => saveToRolodex('sheriff')} disabled={savingSheriff || !county} className="h-6 px-2 text-xs">
                                {savingSheriff ? <Loader2 className="h-3 w-3 animate-spin" /> : <><BookmarkPlus className="h-3 w-3 mr-1" />Save to Rolodex</>}
                              </Button>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">{county ? 'Click Search to find sheriff info' : 'Enter county to enable search'}</p>
                )}
              </div>

              {/* Clerk of Courts Box */}
              <div className="p-3 bg-muted/40 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm flex items-center gap-1">
                    <Users className="h-4 w-4 text-primary" /> Clerk of Courts
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleLookupClerk}
                    disabled={lookingUpClerk || !county}
                    className="h-7 px-2 text-xs"
                    title={!county ? "County required for lookup" : ""}
                  >
                    {lookingUpClerk ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Search className="h-3 w-3 mr-1" />
                    )}
                    {clerkLeads.length > 0 ? 'Re-Search' : 'Search'}
                  </Button>
                </div>
                {clerkLeads.length > 0 ? (
                  <>
                    {(() => {
                      const data = clerkLeads[0]?.data as any;
                      return (
                        <>
                          <p className="font-medium text-sm">{data?.office_name || data?.name || 'Unknown Clerk'}</p>
                          {data?.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="h-3 w-3" />{data.address}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            {data?.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{data.phone}</span>}
                            {data?.website && (
                              <a href={data.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                                <ExternalLink className="h-3 w-3" />Web
                              </a>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t">
                            <Badge variant="outline" className="text-xs">{Math.round((clerkLeads[0].confidence_score || 0) * 100)}%</Badge>
                            {clerkSavedToRolodex ? (
                              <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Saved</span>
                            ) : (
                              <Button size="sm" variant="ghost" onClick={() => saveToRolodex('clerk')} disabled={savingClerk || !county} className="h-6 px-2 text-xs">
                                {savingClerk ? <Loader2 className="h-3 w-3 animate-spin" /> : <><BookmarkPlus className="h-3 w-3 mr-1" />Save to Rolodex</>}
                              </Button>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">{county ? 'Click Search to find clerk info' : 'Enter county to enable search'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Collapsible State Rules Footer */}
          <Collapsible open={rulesOpen} onOpenChange={setRulesOpen}>
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between cursor-pointer p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors border-t">
                <span className="font-medium text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  {stateConfig.name} State Rules & Statutes
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${rulesOpen ? "rotate-180" : ""}`} />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Garnishment Rules */}
                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-sm">Wage Garnishment</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Cap: </span>
                      <span>{stateConfig.garnishmentCap}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Response: </span>
                      <Badge variant="outline" className="text-xs">{stateConfig.employerResponseDeadline}</Badge>
                    </div>
                    {stateConfig.garnishmentRenewalPeriod && (
                      <div>
                        <span className="text-muted-foreground">Renewal: </span>
                        <Badge variant="secondary" className="text-xs">{stateConfig.garnishmentRenewalPeriod}</Badge>
                      </div>
                    )}
                  </div>
                </div>

                {/* Judgment & Liens */}
                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Landmark className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-sm">Judgment & Liens</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Judgment Life: </span>
                      <span>{stateConfig.renewalPeriodYears} years</span>
                    </div>
                    {stateConfig.bankLevyRestrictions && (
                      <div className="text-orange-600 text-xs mt-1">
                        ⚠️ {stateConfig.bankLevyRestrictions}
                      </div>
                    )}
                  </div>
                </div>

                {/* Statutes */}
                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-sm">Statutes</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-muted-foreground block">Garnishment:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {stateConfig.statutes.garnishment.map((s, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Execution:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {stateConfig.statutes.execution.map((s, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Liens:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {stateConfig.statutes.liens.map((s, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  );
}
