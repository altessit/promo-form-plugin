import { useState, useEffect } from "react";
import { Mail, Save, Eye, X, Send } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toast } from "sonner";

export const EmailSettings = () => {
  const [settings, setSettings] = useState({
    email_subject: "I tuoi codici promo esclusivi!",
    email_title: "I tuoi codici promo",
    email_greeting: "Ciao",
    email_intro: "Grazie per esserti registrato! Ecco i codici promo esclusivi delle aziende partner dell'evento:",
    email_outro: "Conserva questa email per utilizzare i codici quando vorrai!",
    email_footer: "Hai ricevuto questa email perché ti sei registrato all'evento.",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.getFormSettings();
        setSettings({
          email_subject: res.data.email_subject || "I tuoi codici promo esclusivi!",
          email_title: res.data.email_title || "I tuoi codici promo",
          email_greeting: res.data.email_greeting || "Ciao",
          email_intro: res.data.email_intro || "Grazie per esserti registrato! Ecco i codici promo esclusivi delle aziende partner dell'evento:",
          email_outro: res.data.email_outro || "Conserva questa email per utilizzare i codici quando vorrai!",
          email_footer: res.data.email_footer || "Hai ricevuto questa email perché ti sei registrato all'evento.",
        });
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateFormSettings(settings);
      toast.success("Impostazioni email salvate con successo");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Errore nel salvataggio");
    } finally {
      setSaving(false);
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
            Personalizza Email
          </h1>
          <p className="text-slate-500 mt-2">
            Modifica i testi dell'email inviata agli iscritti
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setShowPreview(true)}
            className="border-slate-200"
            data-testid="preview-email-button"
          >
            <Eye className="h-4 w-4 mr-2" />
            Anteprima
          </Button>
          <Button
            onClick={handleSave}
            className="bg-black hover:bg-slate-800 text-white"
            disabled={saving}
            data-testid="save-email-settings-button"
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Salvataggio..." : "Salva"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Settings Form */}
        <div className="space-y-6">
          {/* Subject */}
          <Card className="border border-slate-200 shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <Send className="h-5 w-5" />
                Oggetto Email
              </CardTitle>
              <CardDescription>
                L'oggetto che appare nella casella di posta
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="email_subject">Oggetto</Label>
                <Input
                  id="email_subject"
                  value={settings.email_subject}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_subject: e.target.value }))}
                  placeholder="I tuoi codici promo esclusivi!"
                  data-testid="email-subject-input"
                />
              </div>
            </CardContent>
          </Card>

          {/* Email Content */}
          <Card className="border border-slate-200 shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <Mail className="h-5 w-5" />
                Contenuto Email
              </CardTitle>
              <CardDescription>
                Personalizza i testi del corpo dell'email
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email_title">Titolo (intestazione)</Label>
                <Input
                  id="email_title"
                  value={settings.email_title}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_title: e.target.value }))}
                  placeholder="I tuoi codici promo"
                  data-testid="email-title-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email_greeting">Saluto</Label>
                <Input
                  id="email_greeting"
                  value={settings.email_greeting}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_greeting: e.target.value }))}
                  placeholder="Ciao"
                  data-testid="email-greeting-input"
                />
                <p className="text-xs text-slate-500">Seguito dal nome dell'utente (es. "Ciao Mario,")</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email_intro">Messaggio introduttivo</Label>
                <Textarea
                  id="email_intro"
                  value={settings.email_intro}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_intro: e.target.value }))}
                  placeholder="Grazie per esserti registrato!..."
                  rows={3}
                  data-testid="email-intro-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email_outro">Messaggio finale</Label>
                <Textarea
                  id="email_outro"
                  value={settings.email_outro}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_outro: e.target.value }))}
                  placeholder="Conserva questa email..."
                  rows={2}
                  data-testid="email-outro-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email_footer">Footer</Label>
                <Input
                  id="email_footer"
                  value={settings.email_footer}
                  onChange={(e) => setSettings((prev) => ({ ...prev, email_footer: e.target.value }))}
                  placeholder="Hai ricevuto questa email perché..."
                  data-testid="email-footer-input"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Live Preview */}
        <Card className="border border-slate-200 shadow-none h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Anteprima Email</CardTitle>
            <CardDescription>Come apparirà l'email agli iscritti</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-slate-100 p-4 rounded-lg">
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                {/* Email Header */}
                <div className="p-6 text-center border-b border-slate-200">
                  <h2 className="text-xl font-bold text-slate-900">
                    {settings.email_title || "I tuoi codici promo"}
                  </h2>
                </div>
                
                {/* Email Body */}
                <div className="p-6 space-y-4">
                  <p className="text-slate-900">
                    {settings.email_greeting || "Ciao"} <strong>Mario</strong>,
                  </p>
                  <p className="text-slate-600 text-sm">
                    {settings.email_intro || "Grazie per esserti registrato!..."}
                  </p>
                  
                  {/* Sample promo table */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2 text-xs uppercase text-slate-500 grid grid-cols-3 gap-2">
                      <span>Azienda</span>
                      <span>Codice</span>
                      <span>Sconto</span>
                    </div>
                    <div className="px-4 py-3 grid grid-cols-3 gap-2 items-center border-t border-slate-200">
                      <span className="font-medium text-sm">Esempio Srl</span>
                      <code className="bg-black text-white px-2 py-1 rounded text-xs">PROMO20</code>
                      <span className="text-slate-600 text-sm">20% di sconto</span>
                    </div>
                  </div>
                  
                  <p className="text-slate-600 text-sm">
                    {settings.email_outro || "Conserva questa email..."}
                  </p>
                </div>
                
                {/* Email Footer */}
                <div className="bg-slate-50 px-6 py-4 text-center border-t border-slate-200">
                  <p className="text-slate-400 text-xs">
                    {settings.email_footer || "Hai ricevuto questa email..."}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Full Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto relative">
            <button
              onClick={() => setShowPreview(false)}
              className="absolute top-4 right-4 z-10 bg-black text-white rounded-full p-2 hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            
            <div className="p-8">
              {/* Email client mockup */}
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                {/* Email client header */}
                <div className="bg-slate-100 px-4 py-3 border-b border-slate-200">
                  <p className="text-sm"><strong>Da:</strong> noreply@ampustica.com</p>
                  <p className="text-sm"><strong>A:</strong> mario.rossi@email.com</p>
                  <p className="text-sm"><strong>Oggetto:</strong> {settings.email_subject}</p>
                </div>
                
                {/* Email content */}
                <div className="bg-slate-50 p-6">
                  <div className="bg-white rounded-lg border border-slate-200 max-w-lg mx-auto">
                    {/* Header */}
                    <div className="p-8 text-center border-b border-slate-200">
                      <h1 className="text-2xl font-bold text-slate-900">
                        {settings.email_title}
                      </h1>
                    </div>
                    
                    {/* Body */}
                    <div className="p-8 space-y-6">
                      <p className="text-slate-900">
                        {settings.email_greeting} <strong>Mario</strong>,
                      </p>
                      <p className="text-slate-600 text-sm">
                        {settings.email_intro}
                      </p>
                      
                      {/* Table */}
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs uppercase text-slate-500">Azienda</th>
                              <th className="px-4 py-2 text-left text-xs uppercase text-slate-500">Codice</th>
                              <th className="px-4 py-2 text-left text-xs uppercase text-slate-500">Sconto</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t border-slate-200">
                              <td className="px-4 py-3 font-medium">Tech Store</td>
                              <td className="px-4 py-3">
                                <code className="bg-black text-white px-2 py-1 rounded text-sm">TECH25</code>
                              </td>
                              <td className="px-4 py-3 text-slate-600 text-sm">25% su elettronica</td>
                            </tr>
                            <tr className="border-t border-slate-200">
                              <td className="px-4 py-3 font-medium">Fashion Hub</td>
                              <td className="px-4 py-3">
                                <code className="bg-black text-white px-2 py-1 rounded text-sm">STYLE15</code>
                              </td>
                              <td className="px-4 py-3 text-slate-600 text-sm">15% su abbigliamento</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      
                      <p className="text-slate-600 text-sm">
                        {settings.email_outro}
                      </p>
                    </div>
                    
                    {/* Footer */}
                    <div className="bg-slate-50 px-8 py-4 text-center border-t border-slate-200">
                      <p className="text-slate-400 text-xs">
                        {settings.email_footer}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailSettings;
