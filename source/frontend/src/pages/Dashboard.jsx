import { useState, useEffect } from "react";
import { Building2, Users, ArrowRight, Mail, MailCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { DASHBOARD } from "@/constants/testIds";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Link } from "react-router-dom";

export const Dashboard = () => {
  const [stats, setStats] = useState({ total_companies: 0, total_registrations: 0 });
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, regRes] = await Promise.all([
          api.getStats(),
          api.getRegistrations(),
        ]);
        setStats(statsRes.data);
        // Get last 5 registrations
        const sorted = regRes.data.sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );
        setRecentRegistrations(sorted.slice(0, 5));
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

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
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          Dashboard
        </h1>
        <p className="text-slate-500 mt-2">
          Panoramica delle aziende e registrazioni
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card 
          className="border border-slate-200 shadow-none hover:shadow-sm transition-shadow stagger-1 animate-fade-in-up"
          data-testid={DASHBOARD.statsCompanies}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wide">
              Aziende Partner
            </CardTitle>
            <Building2 className="h-5 w-5 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-heading font-bold text-slate-900">
              {stats.total_companies}
            </div>
            <Link 
              to="/admin/companies" 
              className="text-sm text-slate-500 hover:text-black flex items-center gap-1 mt-2 transition-colors"
            >
              Gestisci aziende <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card 
          className="border border-slate-200 shadow-none hover:shadow-sm transition-shadow stagger-2 animate-fade-in-up"
          data-testid={DASHBOARD.statsRegistrations}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wide">
              Iscritti Totali
            </CardTitle>
            <Users className="h-5 w-5 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-heading font-bold text-slate-900">
              {stats.total_registrations}
            </div>
            <Link 
              to="/admin/registrations" 
              className="text-sm text-slate-500 hover:text-black flex items-center gap-1 mt-2 transition-colors"
            >
              Vedi tutti gli iscritti <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Registrations */}
      <Card className="border border-slate-200 shadow-none stagger-3 animate-fade-in-up">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading text-xl font-semibold text-slate-900">
            Registrazioni Recenti
          </CardTitle>
          <Link 
            to="/admin/registrations"
            className="text-sm text-slate-500 hover:text-black flex items-center gap-1 transition-colors"
          >
            Vedi tutti <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentRegistrations.length === 0 ? (
            <p className="text-slate-500 text-center py-8">
              Nessuna registrazione ancora
            </p>
          ) : (
            <Table data-testid={DASHBOARD.recentTable}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Nome</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Email</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Data</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-slate-500">Email</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRegistrations.map((reg) => (
                  <TableRow key={reg.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">
                      {reg.first_name} {reg.last_name}
                    </TableCell>
                    <TableCell className="text-slate-600">{reg.email}</TableCell>
                    <TableCell className="text-slate-500">
                      {format(new Date(reg.created_at), "d MMM yyyy", { locale: it })}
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
