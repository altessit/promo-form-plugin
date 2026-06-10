import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { api } from "@/lib/api";
import { PUBLIC_FORM } from "@/constants/testIds";
import { toast } from "sonner";

const DEFAULT_BG = "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAxODF8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwYWJzdHJhY3QlMjBsaWdodCUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzgwOTk5NjU3fDA&ixlib=rb-4.1.0&q=85";

export const PublicForm = () => {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    gdpr_consent: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState({});
  const [settings, setSettings] = useState({
    background_image: DEFAULT_BG,
    title: "Codici Promo Esclusivi",
    description: "Registrati per ricevere tutti i codici sconto delle aziende partner dell'evento",
    form_title: "Iscriviti all'Evento",
    form_subtitle: "Compila il form per ricevere i codici promo",
    submit_button_text: "Registrati",
    gdpr_text: "Acconsento al trattamento dei miei dati personali ai sensi del GDPR per ricevere comunicazioni relative all'evento",
    success_title: "Registrazione Completata!",
    success_message: "Controlla la tua casella email. Riceverai a breve tutti i codici promo esclusivi delle aziende partner.",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.getFormSettings();
        setSettings({
          background_image: res.data.background_image || DEFAULT_BG,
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
      }
    };
    fetchSettings();
  }, []);

  const validate = () => {
    const newErrors = {};
    if (!formData.first_name.trim()) newErrors.first_name = "Il nome è obbligatorio";
    if (!formData.last_name.trim()) newErrors.last_name = "Il cognome è obbligatorio";
    if (!formData.email.trim()) {
      newErrors.email = "L'email è obbligatoria";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Inserisci un'email valida";
    }
    if (!formData.phone.trim()) newErrors.phone = "Il telefono è obbligatorio";
    if (!formData.gdpr_consent) newErrors.gdpr_consent = "Devi accettare il trattamento dei dati";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await api.createRegistration(formData);
      setSuccess(true);
      toast.success("Registrazione completata!");
    } catch (error) {
      console.error("Error submitting registration:", error);
      if (error.response?.data?.detail === "Email already registered") {
        toast.error("Questa email è già registrata");
        setErrors({ email: "Questa email è già registrata" });
      } else {
        toast.error("Errore nella registrazione. Riprova.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div 
        className="min-h-screen flex flex-col"
        data-testid={PUBLIC_FORM.successMessage}
      >
        {/* Mobile Hero Header */}
        <div 
          className="lg:hidden h-48 bg-cover bg-center relative"
          style={{
            backgroundImage: `url('${settings.background_image}')`,
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="backdrop-blur-xl bg-white/80 p-6 rounded-xl text-center w-full max-w-sm">
              <h2 className="font-heading text-xl font-bold text-slate-900 mb-2">
                {settings.title}
              </h2>
              <p className="text-slate-600 text-sm">
                {settings.description}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row">
          {/* Desktop Hero - Left Side */}
          <div 
            className="hidden lg:flex lg:w-1/2 items-center justify-center bg-cover bg-center"
            style={{
              backgroundImage: `url('${settings.background_image}')`,
            }}
          >
            <div className="backdrop-blur-xl bg-white/70 p-12 rounded-2xl max-w-md text-center">
              <h2 className="font-heading text-3xl font-bold text-slate-900 mb-4">
                {settings.title}
              </h2>
              <p className="text-slate-600">
                {settings.description}
              </p>
            </div>
          </div>

          {/* Success Message - Right Side */}
          <div className="flex-1 lg:w-1/2 flex items-center justify-center p-6 lg:p-12 bg-[#FAFAFA]">
            <div className="w-full max-w-md text-center">
              <div className="mb-6 lg:mb-8 inline-flex items-center justify-center w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-emerald-100">
                <CheckCircle2 className="h-8 w-8 lg:h-10 lg:w-10 text-emerald-600" />
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight mb-4">
                {settings.success_title}
              </h1>
              <p className="text-slate-600 text-base lg:text-lg mb-6 lg:mb-8">
                {settings.success_message}
              </p>
              <p className="text-slate-500 text-sm">
                Non hai ricevuto l'email? Controlla la cartella spam o contatta l'organizzatore.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen flex flex-col"
      data-testid={PUBLIC_FORM.container}
    >
      {/* Mobile Hero Header */}
      <div 
        className="lg:hidden h-48 sm:h-56 bg-cover bg-center relative"
        style={{
          backgroundImage: `url('${settings.background_image}')`,
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="backdrop-blur-xl bg-white/80 p-6 rounded-xl text-center w-full max-w-sm">
            <h2 className="font-heading text-xl font-bold text-slate-900 mb-2">
              {settings.title}
            </h2>
            <p className="text-slate-600 text-sm">
              {settings.description}
            </p>
          </div>
        </div>
        {/* Admin Link - Mobile */}
        <Link
          to="/login"
          className="absolute top-3 right-3 text-white/70 hover:text-white transition-colors bg-black/20 rounded-full p-2"
          data-testid={PUBLIC_FORM.adminLink}
          title="Area Admin"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Hero - Left Side */}
        <div 
          className="hidden lg:flex lg:w-1/2 items-center justify-center bg-cover bg-center relative"
          style={{
            backgroundImage: `url('${settings.background_image}')`,
          }}
        >
          <div className="backdrop-blur-xl bg-white/70 p-12 rounded-2xl max-w-md text-center">
            <h2 className="font-heading text-3xl font-bold text-slate-900 mb-4">
              {settings.title}
            </h2>
            <p className="text-slate-600">
              {settings.description}
            </p>
          </div>
        </div>

        {/* Form - Right Side */}
        <div className="flex-1 lg:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-12 bg-[#FAFAFA] relative">
          {/* Admin Link - Desktop */}
          <Link
            to="/login"
            className="hidden lg:block absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            data-testid={`${PUBLIC_FORM.adminLink}-desktop`}
            title="Area Admin"
          >
            <Settings className="h-5 w-5" />
          </Link>

          <Card className="w-full max-w-md border border-slate-200 shadow-none">
            <CardHeader className="space-y-1 pb-4 lg:pb-6">
              <CardTitle className="font-heading text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
                {settings.form_title}
              </CardTitle>
              <CardDescription className="text-slate-500 text-sm">
                {settings.form_subtitle}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-5">
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <div className="space-y-1.5 lg:space-y-2">
                    <Label htmlFor="first_name" className="text-slate-700 text-sm">
                      Nome *
                    </Label>
                    <Input
                      id="first_name"
                      value={formData.first_name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                      placeholder="Mario"
                      className={`h-10 lg:h-11 ${errors.first_name ? "border-red-500" : ""}`}
                      data-testid={PUBLIC_FORM.firstNameInput}
                    />
                    {errors.first_name && (
                      <p className="text-red-500 text-xs">{errors.first_name}</p>
                    )}
                  </div>
                  <div className="space-y-1.5 lg:space-y-2">
                    <Label htmlFor="last_name" className="text-slate-700 text-sm">
                      Cognome *
                    </Label>
                    <Input
                      id="last_name"
                      value={formData.last_name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                      placeholder="Rossi"
                      className={`h-10 lg:h-11 ${errors.last_name ? "border-red-500" : ""}`}
                      data-testid={PUBLIC_FORM.lastNameInput}
                    />
                    {errors.last_name && (
                      <p className="text-red-500 text-xs">{errors.last_name}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 lg:space-y-2">
                  <Label htmlFor="email" className="text-slate-700 text-sm">
                    Email *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="mario.rossi@email.com"
                    className={`h-10 lg:h-11 ${errors.email ? "border-red-500" : ""}`}
                    data-testid={PUBLIC_FORM.emailInput}
                  />
                  {errors.email && (
                    <p className="text-red-500 text-xs">{errors.email}</p>
                  )}
                </div>

                <div className="space-y-1.5 lg:space-y-2">
                  <Label htmlFor="phone" className="text-slate-700 text-sm">
                    Telefono *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="+39 123 456 7890"
                    className={`h-10 lg:h-11 ${errors.phone ? "border-red-500" : ""}`}
                    data-testid={PUBLIC_FORM.phoneInput}
                  />
                  {errors.phone && (
                    <p className="text-red-500 text-xs">{errors.phone}</p>
                  )}
                </div>

                <div className="flex items-start space-x-3 pt-1 lg:pt-2">
                  <input
                    type="checkbox"
                    id="gdpr_consent"
                    checked={formData.gdpr_consent}
                    onChange={(e) => setFormData((prev) => ({ ...prev, gdpr_consent: e.target.checked }))}
                    className={`h-4 w-4 mt-0.5 rounded border-slate-300 text-black focus:ring-black ${errors.gdpr_consent ? "border-red-500" : ""}`}
                    data-testid={PUBLIC_FORM.gdprCheckbox}
                  />
                  <div className="grid gap-1 leading-none">
                    <Label
                      htmlFor="gdpr_consent"
                      className="text-xs sm:text-sm text-slate-600 font-normal cursor-pointer leading-relaxed"
                    >
                      {settings.gdpr_text} *
                    </Label>
                    {errors.gdpr_consent && (
                      <p className="text-red-500 text-xs">{errors.gdpr_consent}</p>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-black hover:bg-slate-800 text-white h-11 lg:h-12 text-sm lg:text-base font-medium mt-4 lg:mt-6"
                  disabled={submitting}
                  data-testid={PUBLIC_FORM.submitButton}
                >
                  {submitting ? "Invio in corso..." : settings.submit_button_text}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PublicForm;
