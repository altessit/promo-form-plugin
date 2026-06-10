import { useState, useEffect } from "react";
import { Image, Type, Save, Eye, X, FileText, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { toast } from "sonner";

const DEFAULT_BG = "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAxODF8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwYWJzdHJhY3QlMjBsaWdodCUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzgwOTk5NjU3fDA&ixlib=rb-4.1.0&q=85";

export const Customize = () => {
  const [settings, setSettings] = useState({
    background_image: "",
    title: "Codici Promo Esclusivi",
    description: "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento",
    form_title: "Iscriviti all'Evento",
    form_subtitle: "Compila il form per ricevere i codici promo",
    submit_button_text: "Registrati",
    gdpr_text: "Acconsento al trattamento dei miei dati personali ai sensi del GDPR per ricevere comunicazioni relative all'evento",
    success_title: "Registrazione Completata!",
    success_message: "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner.",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState("form"); // "form" or "success"

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.getFormSettings();
        setSettings({
          background_image: res.data.background_image || "",
          title: res.data.title || "Codici Promo Esclusivi",
          description: res.data.description || "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento",
          form_title: res.data.form_title || "Iscriviti all'Evento",
          form_subtitle: res.data.form_subtitle || "Compila il form per ricevere i codici promo",
          submit_button_text: res.data.submit_button_text || "Registrati",
          gdpr_text: res.data.gdpr_text || "Acconsento al trattamento dei miei dati personali ai sensi del GDPR per ricevere comunicazioni relative all'evento",
          success_title: res.data.success_title || "Registrazione Completata!",
          success_message: res.data.success_message || "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner.",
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
      toast.success("Impostazioni salvate con successo");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Errore nel salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Il file è troppo grande (max 5MB)");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings((prev) => ({ ...prev, background_image: reader.result }));
      };
      reader.readAsDataURL(file);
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
            Personalizza Form
          </h1>
          <p className="text-slate-500 mt-2">
            Modifica l'aspetto e i testi del form pubblico
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setShowPreview(true)}
            className="border-slate-200"
            data-testid="preview-button"
          >
            <Eye className="h-4 w-4 mr-2" />
            Anteprima
          </Button>
          <Button
            onClick={handleSave}
            className="bg-black hover:bg-slate-800 text-white"
            disabled={saving}
            data-testid="save-settings-button"
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Salvataggio..." : "Salva"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="hero" className="space-y-6">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="hero" className="data-[state=active]:bg-white">
            <Image className="h-4 w-4 mr-2" />
            Sezione Hero
          </TabsTrigger>
          <TabsTrigger value="form" className="data-[state=active]:bg-white">
            <FileText className="h-4 w-4 mr-2" />
            Form
          </TabsTrigger>
          <TabsTrigger value="success" className="data-[state=active]:bg-white">
            <CheckCircle className="h-4 w-4 mr-2" />
            Successo
          </TabsTrigger>
        </TabsList>

        {/* Hero Section Tab */}
        <TabsContent value="hero">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              {/* Background Image */}
              <Card className="border border-slate-200 shadow-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Image className="h-5 w-5" />
                    Immagine di Sfondo
                  </CardTitle>
                  <CardDescription>
                    Carica un'immagine o inserisci un URL
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="bg-upload">Carica Immagine</Label>
                    <Input
                      id="bg-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="cursor-pointer"
                      data-testid="background-upload-input"
                    />
                  </div>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-slate-500">oppure</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bg-url">URL Immagine</Label>
                    <Input
                      id="bg-url"
                      type="url"
                      value={settings.background_image?.startsWith("data:") ? "" : settings.background_image}
                      onChange={(e) => setSettings((prev) => ({ ...prev, background_image: e.target.value }))}
                      placeholder="https://example.com/image.jpg"
                      data-testid="background-url-input"
                    />
                  </div>
                  {settings.background_image && (
                    <div className="relative">
                      <img
                        src={settings.background_image}
                        alt="Preview"
                        className="w-full h-32 object-cover rounded-lg border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, background_image: "" }))}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Hero Text Settings */}
              <Card className="border border-slate-200 shadow-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Type className="h-5 w-5" />
                    Testo Hero (Sinistra)
                  </CardTitle>
                  <CardDescription>
                    Testo mostrato nella sezione sinistra
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Titolo</Label>
                    <Input
                      id="title"
                      value={settings.title}
                      onChange={(e) => setSettings((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Codici Promo Esclusivi"
                      data-testid="hero-title-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Descrizione</Label>
                    <Textarea
                      id="description"
                      value={settings.description}
                      onChange={(e) => setSettings((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Registrati per ricevere tutti i codici sconto..."
                      rows={3}
                      data-testid="hero-description-input"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Hero Preview */}
            <Card className="border border-slate-200 shadow-none h-fit lg:sticky lg:top-6">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Anteprima Hero</CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className="relative h-80 rounded-lg overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage: `url('${settings.background_image || DEFAULT_BG}')`,
                  }}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="backdrop-blur-xl bg-white/70 p-8 rounded-2xl max-w-xs text-center">
                      <h2 className="font-heading text-2xl font-bold text-slate-900 mb-3">
                        {settings.title || "Codici Promo Esclusivi"}
                      </h2>
                      <p className="text-slate-600 text-sm">
                        {settings.description || "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Form Tab */}
        <TabsContent value="form">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border border-slate-200 shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <FileText className="h-5 w-5" />
                  Testi Form (Destra)
                </CardTitle>
                <CardDescription>
                  Personalizza i testi del modulo di registrazione
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="form_title">Titolo Form</Label>
                  <Input
                    id="form_title"
                    value={settings.form_title}
                    onChange={(e) => setSettings((prev) => ({ ...prev, form_title: e.target.value }))}
                    placeholder="Iscriviti all'Evento"
                    data-testid="form-title-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="form_subtitle">Sottotitolo Form</Label>
                  <Input
                    id="form_subtitle"
                    value={settings.form_subtitle}
                    onChange={(e) => setSettings((prev) => ({ ...prev, form_subtitle: e.target.value }))}
                    placeholder="Compila il form per ricevere i codici promo"
                    data-testid="form-subtitle-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="submit_button_text">Testo Pulsante</Label>
                  <Input
                    id="submit_button_text"
                    value={settings.submit_button_text}
                    onChange={(e) => setSettings((prev) => ({ ...prev, submit_button_text: e.target.value }))}
                    placeholder="Registrati"
                    data-testid="submit-button-text-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gdpr_text">Testo Consenso GDPR</Label>
                  <Textarea
                    id="gdpr_text"
                    value={settings.gdpr_text}
                    onChange={(e) => setSettings((prev) => ({ ...prev, gdpr_text: e.target.value }))}
                    placeholder="Acconsento al trattamento dei miei dati personali..."
                    rows={3}
                    data-testid="gdpr-text-input"
                  />
                  <p className="text-xs text-slate-500">Testo mostrato accanto alla checkbox del consenso</p>
                </div>
              </CardContent>
            </Card>

            {/* Form Preview */}
            <Card className="border border-slate-200 shadow-none h-fit lg:sticky lg:top-6">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Anteprima Form</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-[#FAFAFA] p-6 rounded-lg">
                  <div className="bg-white border border-slate-200 rounded-lg p-6">
                    <h3 className="font-heading text-2xl font-bold text-slate-900 mb-1">
                      {settings.form_title || "Iscriviti all'Evento"}
                    </h3>
                    <p className="text-slate-500 text-sm mb-6">
                      {settings.form_subtitle || "Compila il form per ricevere i codici promo"}
                    </p>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="h-10 bg-slate-100 rounded-md border border-slate-200"></div>
                        <div className="h-10 bg-slate-100 rounded-md border border-slate-200"></div>
                      </div>
                      <div className="h-10 bg-slate-100 rounded-md border border-slate-200"></div>
                      <div className="h-10 bg-slate-100 rounded-md border border-slate-200"></div>
                      <div className="flex items-start gap-2 text-xs text-slate-600">
                        <div className="w-4 h-4 border border-slate-300 rounded mt-0.5 flex-shrink-0"></div>
                        <span>{settings.gdpr_text || "Acconsento al trattamento dei miei dati personali..."}</span>
                      </div>
                      <div className="h-12 bg-black rounded-md flex items-center justify-center text-white font-medium">
                        {settings.submit_button_text || "Registrati"}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Success Tab */}
        <TabsContent value="success">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border border-slate-200 shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <CheckCircle className="h-5 w-5" />
                  Messaggio di Successo
                </CardTitle>
                <CardDescription>
                  Testo mostrato dopo la registrazione completata
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="success_title">Titolo Successo</Label>
                  <Input
                    id="success_title"
                    value={settings.success_title}
                    onChange={(e) => setSettings((prev) => ({ ...prev, success_title: e.target.value }))}
                    placeholder="Registrazione Completata!"
                    data-testid="success-title-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="success_message">Messaggio Successo</Label>
                  <Textarea
                    id="success_message"
                    value={settings.success_message}
                    onChange={(e) => setSettings((prev) => ({ ...prev, success_message: e.target.value }))}
                    placeholder="Controlla la tua casella email..."
                    rows={4}
                    data-testid="success-message-input"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Success Preview */}
            <Card className="border border-slate-200 shadow-none h-fit lg:sticky lg:top-6">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Anteprima Successo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-[#FAFAFA] p-8 rounded-lg text-center">
                  <div className="mb-6 inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100">
                    <CheckCircle className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="font-heading text-2xl font-bold text-slate-900 mb-3">
                    {settings.success_title || "Registrazione Completata!"}
                  </h3>
                  <p className="text-slate-600 text-sm">
                    {settings.success_message || "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Full Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[80vh] overflow-hidden relative">
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewMode(previewMode === "form" ? "success" : "form")}
                className="bg-white"
              >
                {previewMode === "form" ? "Mostra Successo" : "Mostra Form"}
              </Button>
              <button
                onClick={() => setShowPreview(false)}
                className="bg-black text-white rounded-full p-2 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 h-full">
              {/* Left Side - Hero */}
              <div 
                className="flex items-center justify-center bg-cover bg-center"
                style={{
                  backgroundImage: `url('${settings.background_image || DEFAULT_BG}')`,
                }}
              >
                <div className="backdrop-blur-xl bg-white/70 p-12 rounded-2xl max-w-md text-center">
                  <h2 className="font-heading text-3xl font-bold text-slate-900 mb-4">
                    {settings.title || "Codici Promo Esclusivi"}
                  </h2>
                  <p className="text-slate-600">
                    {settings.description || "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento"}
                  </p>
                </div>
              </div>
              {/* Right Side */}
              <div className="flex items-center justify-center p-8 bg-[#FAFAFA]">
                {previewMode === "form" ? (
                  <div className="w-full max-w-md border border-slate-200 rounded-lg bg-white p-6">
                    <h3 className="font-heading text-2xl font-bold text-slate-900 mb-1">
                      {settings.form_title || "Iscriviti all'Evento"}
                    </h3>
                    <p className="text-slate-500 text-sm mb-6">
                      {settings.form_subtitle || "Compila il form per ricevere i codici promo"}
                    </p>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="h-10 bg-slate-100 rounded-md"></div>
                        <div className="h-10 bg-slate-100 rounded-md"></div>
                      </div>
                      <div className="h-10 bg-slate-100 rounded-md"></div>
                      <div className="h-10 bg-slate-100 rounded-md"></div>
                      <div className="h-12 bg-black rounded-md flex items-center justify-center text-white font-medium">
                        {settings.submit_button_text || "Registrati"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="mb-6 inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100">
                      <CheckCircle className="h-10 w-10 text-emerald-600" />
                    </div>
                    <h3 className="font-heading text-3xl font-bold text-slate-900 mb-4">
                      {settings.success_title || "Registrazione Completata!"}
                    </h3>
                    <p className="text-slate-600 text-lg max-w-md">
                      {settings.success_message || "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customize;
