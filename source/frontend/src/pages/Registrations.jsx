import { useState, useEffect } from "react";
import { Download, Trash2, Mail, MailCheck, Users, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { REGISTRATIONS } from "@/constants/testIds";
import { toast } from "sonner";
import { format } from "date-fns";
import { it } from "date-fns/locale";

export const Registrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRegistration, setSelectedRegistration] = useState(null);
  const [resending, setResending] = useState(null);

  const fetchRegistrations = async () => {
    try {
      const res = await api.getRegistrations();
      const sorted = res.data.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      setRegistrations(sorted);
    } catch (error) {
      console.error("Error fetching registrations:", error);
      toast.error("Errore nel caricamento degli iscritti");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleExportCSV = () => {
    const url = api.exportRegistrations();
    window.open(url, "_blank");
    toast.success("Download CSV avviato");
  };

  const handleDelete = async () => {
    if (!selectedRegistration) return;

    try {
      await api.deleteRegistration(selectedRegistration.id);
      toast.success("Iscrizione eliminata");
      setDeleteDialogOpen(false);
      setSelectedRegistration(null);
      fetchRegistrations();
    } catch (error) {
      console.error("Error deleting registration:", error);
      toast.error("Errore nell'eliminazione");
    }
  };

  const handleResendEmail = async (registration) => {
    setResending(registration.id);
    try {
      await api.resendEmail(registration.id);
      toast.success(`Email reinviata a ${registration.email}`);
      fetchRegistrations();
    } catch (error) {
      console.error("Error resending email:", error);
      toast.error("Errore nel reinvio dell'email");
    } finally {
      setResending(null);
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
            Iscritti
          </h1>
          <p className="text-slate-500 mt-2">
            {registrations.length} persone registrate
          </p>
        </div>
        <Button
          onClick={handleExportCSV}
          variant="outline"
          className="border-slate-200 hover:bg-slate-100"
          data-testid={REGISTRATIONS.exportButton}
        >
          <Download className="h-4 w-4 mr-2" />
          Esporta CSV
        </Button>
      </div>

      {/* Registrations Table */}
      <Card className="border border-slate-200 shadow-none">
        <CardContent className="p-0">
          {registrations.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-lg">Nessun iscritto ancora</p>
              <p className="text-slate-400 text-sm mt-1">
                Gli iscritti appariranno qui quando si registreranno
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table data-testid={REGISTRATIONS.list}>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b border-slate-200">
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500">Nome</TableHead>
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500">Email</TableHead>
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500">Telefono</TableHead>
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500">Data</TableHead>
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500">Email</TableHead>
                    <TableHead className="text-xs uppercase tracking-wide text-slate-500 text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {registrations.map((reg) => (
                    <TableRow 
                      key={reg.id} 
                      className="hover:bg-slate-50"
                      data-testid={REGISTRATIONS.row}
                    >
                      <TableCell className="font-medium text-slate-900">
                        {reg.first_name} {reg.last_name}
                      </TableCell>
                      <TableCell className="text-slate-600">{reg.email}</TableCell>
                      <TableCell className="text-slate-600">{reg.phone}</TableCell>
                      <TableCell className="text-slate-500">
                        {format(new Date(reg.created_at), "d MMM yyyy, HH:mm", { locale: it })}
                      </TableCell>
                      <TableCell>
                        {reg.email_sent ? (
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                            <MailCheck className="h-3 w-3 mr-1" />
                            Inviata
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                            <Mail className="h-3 w-3 mr-1" />
                            In attesa
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleResendEmail(reg)}
                            disabled={resending === reg.id}
                            title="Reinvia email"
                            data-testid={REGISTRATIONS.resendButton}
                          >
                            <RefreshCw className={`h-4 w-4 text-slate-500 ${resending === reg.id ? 'animate-spin' : ''}`} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedRegistration(reg);
                              setDeleteDialogOpen(true);
                            }}
                            data-testid={REGISTRATIONS.deleteButton}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminare questa iscrizione?</AlertDialogTitle>
            <AlertDialogDescription>
              Questa azione non può essere annullata. L'iscrizione di "{selectedRegistration?.first_name} {selectedRegistration?.last_name}" 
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

export default Registrations;
