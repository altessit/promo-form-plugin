import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, X, Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { api } from "@/lib/api";
import { COMPANIES } from "@/constants/testIds";
import { toast } from "sonner";

const initialFormData = {
  name: "",
  logo: "",
  promo_code: "",
  discount_description: "",
  expiry_date: "",
};

export const Companies = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);

  const fetchCompanies = async () => {
    try {
      const res = await api.getCompanies();
      setCompanies(res.data);
    } catch (error) {
      console.error("Error fetching companies:", error);
      toast.error("Errore nel caricamento delle aziende");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleOpenDialog = (company = null) => {
    if (company) {
      setSelectedCompany(company);
      setFormData({
        name: company.name || "",
        logo: company.logo || "",
        promo_code: company.promo_code || "",
        discount_description: company.discount_description || "",
        expiry_date: company.expiry_date || "",
      });
    } else {
      setSelectedCompany(null);
      setFormData(initialFormData);
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedCompany(null);
    setFormData(initialFormData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.promo_code || !formData.discount_description) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    setSubmitting(true);
    try {
      if (selectedCompany) {
        await api.updateCompany(selectedCompany.id, formData);
        toast.success("Azienda aggiornata con successo");
      } else {
        await api.createCompany(formData);
        toast.success("Azienda aggiunta con successo");
      }
      handleCloseDialog();
      fetchCompanies();
    } catch (error) {
      console.error("Error saving company:", error);
      toast.error("Errore nel salvataggio dell'azienda");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedCompany) return;
    
    try {
      await api.deleteCompany(selectedCompany.id);
      toast.success("Azienda eliminata con successo");
      setDeleteDialogOpen(false);
      setSelectedCompany(null);
      fetchCompanies();
    } catch (error) {
      console.error("Error deleting company:", error);
      toast.error("Errore nell'eliminazione dell'azienda");
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Il file è troppo grande (max 2MB)");
        return;
      }
      
      try {
        toast.loading("Caricamento logo...");
        const res = await api.uploadImage(file);
        setFormData((prev) => ({ ...prev, logo: res.data.url }));
        toast.dismiss();
        toast.success("Logo caricato!");
      } catch (error) {
        toast.dismiss();
        console.error("Error uploading logo:", error);
        toast.error("Errore nel caricamento del logo");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Aziende Partner
          </h1>
          <p className="text-slate-500 mt-2">
            Gestisci le aziende e i loro codici promo
          </p>
        </div>
        <Button
          onClick={() => handleOpenDialog()}
          className="bg-black hover:bg-slate-800 text-white"
          data-testid={COMPANIES.addButton}
        >
          <Plus className="h-4 w-4 mr-2" />
          Aggiungi Azienda
        </Button>
      </div>

      {/* Companies Table */}
      <Card className="border border-slate-200 shadow-none">
        <CardContent className="p-0">
          {companies.length === 0 ? (
            <div className="text-center py-16">
              <Building2 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-lg">Nessuna azienda registrata</p>
              <p className="text-slate-400 text-sm mt-1">
                Clicca su "Aggiungi Azienda" per iniziare
              </p>
            </div>
          ) : (
            <Table data-testid={COMPANIES.list}>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Logo</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Azienda</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Codice Promo</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Sconto</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500 text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((company) => (
                  <TableRow 
                    key={company.id} 
                    className="hover:bg-slate-50"
                    data-testid={COMPANIES.row}
                  >
                    <TableCell>
                      {company.logo ? (
                        <img
                          src={company.logo}
                          alt={company.name}
                          className="h-10 w-10 object-cover rounded-lg border border-slate-200"
                        />
                      ) : (
                        <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center">
                          <Building2 className="h-5 w-5 text-slate-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-slate-900">
                      {company.name}
                    </TableCell>
                    <TableCell>
                      <code className="bg-slate-100 text-slate-900 px-2 py-1 rounded text-sm font-mono">
                        {company.promo_code}
                      </code>
                    </TableCell>
                    <TableCell className="text-slate-600 max-w-xs truncate">
                      {company.discount_description}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(company)}
                          data-testid={COMPANIES.editButton}
                        >
                          <Pencil className="h-4 w-4 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedCompany(company);
                            setDeleteDialogOpen(true);
                          }}
                          data-testid={COMPANIES.deleteButton}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-semibold">
              {selectedCompany ? "Modifica Azienda" : "Nuova Azienda"}
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              {selectedCompany ? "Modifica i dati dell'azienda partner" : "Aggiungi una nuova azienda partner con codice promo"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5" data-testid={COMPANIES.form}>
            <div className="space-y-2">
              <Label htmlFor="name">Nome Azienda *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Es. Tech Company"
                data-testid={COMPANIES.nameInput}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="promo_code">Codice Promo *</Label>
              <Input
                id="promo_code"
                value={formData.promo_code}
                onChange={(e) => setFormData((prev) => ({ ...prev, promo_code: e.target.value.toUpperCase() }))}
                placeholder="Es. SCONTO20"
                className="font-mono uppercase"
                data-testid={COMPANIES.promoCodeInput}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount_description">Descrizione Sconto *</Label>
              <Textarea
                id="discount_description"
                value={formData.discount_description}
                onChange={(e) => setFormData((prev) => ({ ...prev, discount_description: e.target.value }))}
                placeholder="Es. 20% di sconto su tutti i prodotti"
                rows={2}
                data-testid={COMPANIES.discountInput}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="logo">Logo (opzionale)</Label>
              <Input
                id="logo"
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="cursor-pointer"
                data-testid={COMPANIES.logoInput}
              />
              {formData.logo && (
                <div className="mt-2 relative inline-block">
                  <img
                    src={formData.logo}
                    alt="Preview"
                    className="h-16 w-16 object-cover rounded-lg border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, logo: "" }))}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="expiry_date">Data Scadenza (opzionale)</Label>
              <Input
                id="expiry_date"
                type="date"
                value={formData.expiry_date}
                onChange={(e) => setFormData((prev) => ({ ...prev, expiry_date: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                data-testid={COMPANIES.cancelButton}
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="bg-black hover:bg-slate-800 text-white"
                disabled={submitting}
                data-testid={COMPANIES.submitButton}
              >
                {submitting ? "Salvataggio..." : selectedCompany ? "Salva Modifiche" : "Aggiungi"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminare questa azienda?</AlertDialogTitle>
            <AlertDialogDescription>
              Questa azione non può essere annullata. L'azienda "{selectedCompany?.name}" 
              verrà rimossa permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Companies;
