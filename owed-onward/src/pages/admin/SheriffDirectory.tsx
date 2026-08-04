import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Search, Edit, Trash2, ExternalLink, Phone, MapPin, Building2, CheckCircle } from "lucide-react";

interface SheriffInfo {
  id: string;
  state_code: string;
  county_name: string;
  sheriff_office_name: string | null;
  address: string | null;
  phone: string | null;
  website_url: string | null;
  civil_division_url: string | null;
  levy_packet_url: string | null;
  fee_schedule_url: string | null;
  accepts_efiling: boolean;
  special_requirements: any;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

const STATES = [
  { code: "MN", name: "Minnesota" },
  { code: "MI", name: "Michigan" },
  { code: "IL", name: "Illinois" },
  { code: "WI", name: "Wisconsin" },
  { code: "IN", name: "Indiana" },
];

export default function SheriffDirectory() {
  const [selectedState, setSelectedState] = useState("MN");
  const [sheriffs, setSheriffs] = useState<SheriffInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingSheriff, setEditingSheriff] = useState<SheriffInfo | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    county_name: "",
    sheriff_office_name: "",
    address: "",
    phone: "",
    website_url: "",
    civil_division_url: "",
    levy_packet_url: "",
    fee_schedule_url: "",
    accepts_efiling: false,
    notes: "",
  });

  useEffect(() => {
    fetchSheriffs();
  }, [selectedState]);

  const fetchSheriffs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("county_sheriff_info")
        .select("*")
        .eq("state_code", selectedState)
        .eq("is_active", true)
        .order("county_name");

      if (error) throw error;
      setSheriffs(data || []);
    } catch (error: any) {
      console.error("Error fetching sheriffs:", error);
      toast.error("Failed to load sheriff directory");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSheriff = async () => {
    if (!formData.county_name) {
      toast.error("Please provide a county name");
      return;
    }

    try {
      const sheriffData = {
        state_code: selectedState,
        county_name: formData.county_name,
        sheriff_office_name: formData.sheriff_office_name || null,
        address: formData.address || null,
        phone: formData.phone || null,
        website_url: formData.website_url || null,
        civil_division_url: formData.civil_division_url || null,
        levy_packet_url: formData.levy_packet_url || null,
        fee_schedule_url: formData.fee_schedule_url || null,
        accepts_efiling: formData.accepts_efiling,
        notes: formData.notes || null,
        is_active: true,
      };

      if (editingSheriff) {
        const { error } = await supabase
          .from("county_sheriff_info")
          .update(sheriffData)
          .eq("id", editingSheriff.id);
        if (error) throw error;
        toast.success("Sheriff info updated");
      } else {
        const { error } = await supabase
          .from("county_sheriff_info")
          .insert(sheriffData);
        if (error) throw error;
        toast.success("Sheriff info added");
      }

      setShowAddDialog(false);
      setEditingSheriff(null);
      resetForm();
      fetchSheriffs();
    } catch (error: any) {
      console.error("Error saving sheriff:", error);
      toast.error(error.message || "Failed to save sheriff info");
    }
  };

  const handleDeleteSheriff = async (id: string) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;
    
    try {
      const { error } = await supabase
        .from("county_sheriff_info")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Entry deleted");
      fetchSheriffs();
    } catch (error: any) {
      toast.error("Failed to delete entry");
    }
  };

  const resetForm = () => {
    setFormData({
      county_name: "",
      sheriff_office_name: "",
      address: "",
      phone: "",
      website_url: "",
      civil_division_url: "",
      levy_packet_url: "",
      fee_schedule_url: "",
      accepts_efiling: false,
      notes: "",
    });
  };

  const openEditDialog = (sheriff: SheriffInfo) => {
    setEditingSheriff(sheriff);
    setFormData({
      county_name: sheriff.county_name,
      sheriff_office_name: sheriff.sheriff_office_name || "",
      address: sheriff.address || "",
      phone: sheriff.phone || "",
      website_url: sheriff.website_url || "",
      civil_division_url: sheriff.civil_division_url || "",
      levy_packet_url: sheriff.levy_packet_url || "",
      fee_schedule_url: sheriff.fee_schedule_url || "",
      accepts_efiling: sheriff.accepts_efiling,
      notes: sheriff.notes || "",
    });
    setShowAddDialog(true);
  };

  const filteredSheriffs = sheriffs.filter(sheriff =>
    sheriff.county_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sheriff.sheriff_office_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Sheriff Directory</h1>
            <p className="text-muted-foreground">
              County-specific sheriff office information and levy requirements
            </p>
          </div>
          <Button onClick={() => { resetForm(); setEditingSheriff(null); setShowAddDialog(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add County
          </Button>
        </div>

        {/* State Tabs */}
        <Tabs value={selectedState} onValueChange={setSelectedState}>
          <TabsList className="grid grid-cols-5 w-full max-w-2xl">
            {STATES.map(state => (
              <TabsTrigger key={state.code} value={state.code} className="relative">
                {state.code}
                {sheriffs.length > 0 && selectedState === state.code && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {sheriffs.length}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {STATES.map(state => (
            <TabsContent key={state.code} value={state.code} className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{sheriffs.length}</p>
                        <p className="text-sm text-muted-foreground">Counties Listed</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-8 w-8 text-green-500" />
                      <div>
                        <p className="text-2xl font-bold">
                          {sheriffs.filter(s => s.accepts_efiling).length}
                        </p>
                        <p className="text-sm text-muted-foreground">Accept E-Filing</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <ExternalLink className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">
                          {sheriffs.filter(s => s.levy_packet_url).length}
                        </p>
                        <p className="text-sm text-muted-foreground">Have Levy Packets</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Directory */}
              <Card>
                <CardHeader>
                  <CardTitle>{state.name} Sheriff Directory</CardTitle>
                  <CardDescription>
                    County sheriff offices and civil division contact information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search counties..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading directory...</div>
                  ) : filteredSheriffs.length === 0 ? (
                    <div className="text-center py-8">
                      <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        {searchTerm 
                          ? "No counties match your search" 
                          : `No sheriff offices listed for ${state.name} yet`}
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => { resetForm(); setEditingSheriff(null); setShowAddDialog(true); }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First County
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>County</TableHead>
                            <TableHead>Contact</TableHead>
                            <TableHead>Resources</TableHead>
                            <TableHead>E-Filing</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredSheriffs.map((sheriff) => (
                            <TableRow key={sheriff.id}>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{sheriff.county_name} County</p>
                                  {sheriff.sheriff_office_name && (
                                    <p className="text-sm text-muted-foreground">{sheriff.sheriff_office_name}</p>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  {sheriff.phone && (
                                    <div className="flex items-center gap-1 text-sm">
                                      <Phone className="h-3 w-3" />
                                      {sheriff.phone}
                                    </div>
                                  )}
                                  {sheriff.address && (
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                      <MapPin className="h-3 w-3" />
                                      {sheriff.address.slice(0, 30)}...
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {sheriff.website_url && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => window.open(sheriff.website_url!, "_blank")}
                                    >
                                      <ExternalLink className="h-3 w-3 mr-1" />
                                      Website
                                    </Button>
                                  )}
                                  {sheriff.levy_packet_url && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => window.open(sheriff.levy_packet_url!, "_blank")}
                                    >
                                      <ExternalLink className="h-3 w-3 mr-1" />
                                      Levy Packet
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {sheriff.accepts_efiling ? (
                                  <Badge variant="default" className="bg-green-500">Yes</Badge>
                                ) : (
                                  <Badge variant="secondary">No</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEditDialog(sheriff)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteSheriff(sheriff.id)}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Add/Edit Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSheriff ? "Edit Sheriff Info" : "Add County Sheriff"}</DialogTitle>
              <DialogDescription>
                Add sheriff office information for {STATES.find(s => s.code === selectedState)?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>County Name *</Label>
                  <Input
                    placeholder="e.g., Hennepin"
                    value={formData.county_name}
                    onChange={(e) => setFormData({ ...formData, county_name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Sheriff Office Name</Label>
                  <Input
                    placeholder="e.g., Hennepin County Sheriff's Office"
                    value={formData.sheriff_office_name}
                    onChange={(e) => setFormData({ ...formData, sheriff_office_name: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Address</Label>
                <Textarea
                  placeholder="Full mailing address..."
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Phone</Label>
                  <Input
                    placeholder="(555) 555-5555"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <Switch
                    checked={formData.accepts_efiling}
                    onCheckedChange={(v) => setFormData({ ...formData, accepts_efiling: v })}
                  />
                  <Label>Accepts E-Filing</Label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Website URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.website_url}
                    onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Civil Division URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.civil_division_url}
                    onChange={(e) => setFormData({ ...formData, civil_division_url: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Levy Packet URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.levy_packet_url}
                    onChange={(e) => setFormData({ ...formData, levy_packet_url: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Fee Schedule URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.fee_schedule_url}
                    onChange={(e) => setFormData({ ...formData, fee_schedule_url: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  placeholder="Any special requirements or notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveSheriff}>
                {editingSheriff ? "Save Changes" : "Add County"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
