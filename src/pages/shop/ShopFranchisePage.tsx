import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import {
  FRANCHISE_INVESTMENT_ITEMS,
  FRANCHISE_PROPERTY_ITEMS,
  FRANCHISE_TIMELINE_ITEMS,
  type SelectOption,
} from "@/lib/select-items";
import { submitFranchiseEnquiry } from "@/services/franchise.service";
import { fetchPublicSiteSettings } from "@/services/site-settings.service";
import { INDIAN_MOBILE_PATTERN } from "@/types/contact";
import {
  FRANCHISE_FIELD_LIMITS,
  INDIAN_PIN_PATTERN,
  type CreateFranchiseEnquiryPayload,
  type FranchiseInvestmentCapacity,
  type FranchisePropertyStatus,
  type FranchiseStartTimeline,
} from "@/types/franchise";

type ExperienceValue = "" | "true" | "false";

type FormState = {
  fullName: string;
  mobileNumber: string;
  email: string;
  city: string;
  pinCode: string;
  propertyStatus: FranchisePropertyStatus | "";
  carpetArea: string;
  hasBusinessExperience: ExperienceValue;
  businessDetails: string;
  investmentCapacity: FranchiseInvestmentCapacity | "";
  startTimeline: FranchiseStartTimeline | "";
  consentToContact: boolean;
};

const EXPERIENCE_ITEMS: SelectOption[] = [
  { value: "true", label: "Has business experience" },
  { value: "false", label: "Fresher" },
];

const emptyForm: FormState = {
  fullName: "",
  mobileNumber: "",
  email: "",
  city: "",
  pinCode: "",
  propertyStatus: "",
  carpetArea: "",
  hasBusinessExperience: "",
  businessDetails: "",
  investmentCapacity: "",
  startTimeline: "",
  consentToContact: false,
};

function whatsappHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}

function validate(form: FormState): string | null {
  const fullName = form.fullName.trim();
  const mobileNumber = form.mobileNumber.trim();
  const email = form.email.trim();
  const city = form.city.trim();
  const pinCode = form.pinCode.trim();
  const carpetArea = form.carpetArea.trim();
  const businessDetails = form.businessDetails.trim();

  if (!fullName) return "Enter your full name";
  if (fullName.length > FRANCHISE_FIELD_LIMITS.fullName) {
    return `Name must be at most ${FRANCHISE_FIELD_LIMITS.fullName} characters`;
  }
  if (!mobileNumber) return "Enter your mobile number";
  if (
    mobileNumber.length > FRANCHISE_FIELD_LIMITS.mobileNumber ||
    !INDIAN_MOBILE_PATTERN.test(mobileNumber)
  ) {
    return "Enter a valid Indian mobile number";
  }
  if (!email) return "Enter your email";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address";
  }
  if (email.length > FRANCHISE_FIELD_LIMITS.email) {
    return `Email must be at most ${FRANCHISE_FIELD_LIMITS.email} characters`;
  }
  if (!city) return "Enter your city";
  if (city.length > FRANCHISE_FIELD_LIMITS.city) {
    return `City must be at most ${FRANCHISE_FIELD_LIMITS.city} characters`;
  }
  if (!INDIAN_PIN_PATTERN.test(pinCode)) {
    return "PIN code must be 6 digits and cannot start with 0";
  }
  if (!form.propertyStatus) return "Select the property status";
  if (carpetArea.length > FRANCHISE_FIELD_LIMITS.carpetArea) {
    return `Carpet area must be at most ${FRANCHISE_FIELD_LIMITS.carpetArea} characters`;
  }
  if (!form.hasBusinessExperience) return "Select your business experience";
  if (businessDetails.length > FRANCHISE_FIELD_LIMITS.businessDetails) {
    return `Business details must be at most ${FRANCHISE_FIELD_LIMITS.businessDetails} characters`;
  }
  if (!form.investmentCapacity) return "Select your investment capacity";
  if (!form.startTimeline) return "Select when you want to start";
  if (!form.consentToContact) {
    return "Accept contact consent to submit your enquiry";
  }
  return null;
}

function toPayload(form: FormState): CreateFranchiseEnquiryPayload {
  const carpetArea = form.carpetArea.trim();
  const businessDetails = form.businessDetails.trim();
  const payload: CreateFranchiseEnquiryPayload = {
    fullName: form.fullName.trim(),
    mobileNumber: form.mobileNumber.trim(),
    email: form.email.trim().toLowerCase(),
    city: form.city.trim(),
    pinCode: form.pinCode.trim(),
    propertyStatus: form.propertyStatus as FranchisePropertyStatus,
    hasBusinessExperience: form.hasBusinessExperience === "true",
    investmentCapacity: form.investmentCapacity as FranchiseInvestmentCapacity,
    startTimeline: form.startTimeline as FranchiseStartTimeline,
    consentToContact: true,
  };
  if (carpetArea) payload.carpetArea = carpetArea;
  if (businessDetails) payload.businessDetails = businessDetails;
  return payload;
}

function EnumSelect({
  id,
  label,
  value,
  placeholder,
  items,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  items: SelectOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || null}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
        items={items}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-full bg-white">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ShopFranchisePage() {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitted, setSubmitted] = useState(false);

  const settingsQuery = useQuery({
    queryKey: queryKeys.shop.siteSettings,
    queryFn: fetchPublicSiteSettings,
    staleTime: 60_000,
  });
  const settings = settingsQuery.data;

  const submitMutation = useMutation({
    mutationFn: submitFranchiseEnquiry,
    onSuccess: () => {
      setSubmitted(true);
      setForm(emptyForm);
      toast.success("Enquiry received — we’ll be in touch");
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not submit your enquiry",
      );
    },
  });

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const error = validate(form);
    if (error) {
      toast.error(error);
      return;
    }
    submitMutation.mutate(toPayload(form));
  }

  const pending = submitMutation.isPending;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div>
        <p className="text-sm font-medium tracking-wide text-[#8B5E3C]">
          Franchise
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight text-[#3D2B1F]">
          Open a Chaaya store
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Tell us about yourself and the location you have in mind. We’ll
          review your enquiry and contact you on the details you share.
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_0.7fr]">
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitted ? (
            <div className="rounded-2xl border border-[#E8DFD3] bg-white p-6">
              <h2 className="text-lg font-medium text-[#3D2B1F]">Thank you</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Your franchise enquiry was received. We’ll contact you on the
                email or mobile number you shared.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4 border-[#D9CBB8]"
                onClick={() => setSubmitted(false)}
              >
                Submit another enquiry
              </Button>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border border-[#E8DFD3] bg-white p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="franchise-name">Full name *</Label>
                  <Input
                    id="franchise-name"
                    value={form.fullName}
                    maxLength={FRANCHISE_FIELD_LIMITS.fullName}
                    onChange={(event) =>
                      updateField("fullName", event.target.value)
                    }
                    disabled={pending}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="franchise-mobile">Mobile number *</Label>
                  <Input
                    id="franchise-mobile"
                    inputMode="tel"
                    placeholder="9876543210"
                    value={form.mobileNumber}
                    maxLength={FRANCHISE_FIELD_LIMITS.mobileNumber}
                    onChange={(event) =>
                      updateField("mobileNumber", event.target.value)
                    }
                    disabled={pending}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="franchise-email">Email *</Label>
                  <Input
                    id="franchise-email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    maxLength={FRANCHISE_FIELD_LIMITS.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    disabled={pending}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="franchise-city">City *</Label>
                  <Input
                    id="franchise-city"
                    value={form.city}
                    maxLength={FRANCHISE_FIELD_LIMITS.city}
                    onChange={(event) => updateField("city", event.target.value)}
                    disabled={pending}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="franchise-pin">PIN code *</Label>
                  <Input
                    id="franchise-pin"
                    inputMode="numeric"
                    placeholder="500034"
                    value={form.pinCode}
                    maxLength={FRANCHISE_FIELD_LIMITS.pinCode}
                    onChange={(event) =>
                      updateField("pinCode", event.target.value)
                    }
                    disabled={pending}
                    required
                  />
                </div>
                <EnumSelect
                  id="franchise-property"
                  label="Property status *"
                  value={form.propertyStatus}
                  placeholder="Select property status"
                  items={FRANCHISE_PROPERTY_ITEMS}
                  disabled={pending}
                  onChange={(value) =>
                    updateField(
                      "propertyStatus",
                      value as FranchisePropertyStatus,
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="franchise-area">Carpet area</Label>
                <Input
                  id="franchise-area"
                  placeholder="1500 sq. ft."
                  value={form.carpetArea}
                  maxLength={FRANCHISE_FIELD_LIMITS.carpetArea}
                  onChange={(event) =>
                    updateField("carpetArea", event.target.value)
                  }
                  disabled={pending}
                />
              </div>

              <EnumSelect
                id="franchise-experience"
                label="Business experience *"
                value={form.hasBusinessExperience}
                placeholder="Select experience"
                items={EXPERIENCE_ITEMS}
                disabled={pending}
                onChange={(value) =>
                  updateField(
                    "hasBusinessExperience",
                    value === "false" ? "false" : "true",
                  )
                }
              />

              <div className="space-y-2">
                <Label htmlFor="franchise-details">Business details</Label>
                <Textarea
                  id="franchise-details"
                  placeholder="Ran a home decor store for 4 years"
                  value={form.businessDetails}
                  maxLength={FRANCHISE_FIELD_LIMITS.businessDetails}
                  onChange={(event) =>
                    updateField("businessDetails", event.target.value)
                  }
                  disabled={pending}
                  rows={4}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <EnumSelect
                  id="franchise-investment"
                  label="Investment capacity *"
                  value={form.investmentCapacity}
                  placeholder="Select investment"
                  items={FRANCHISE_INVESTMENT_ITEMS}
                  disabled={pending}
                  onChange={(value) =>
                    updateField(
                      "investmentCapacity",
                      value as FranchiseInvestmentCapacity,
                    )
                  }
                />
                <EnumSelect
                  id="franchise-timeline"
                  label="When do you want to start? *"
                  value={form.startTimeline}
                  placeholder="Select a timeline"
                  items={FRANCHISE_TIMELINE_ITEMS}
                  disabled={pending}
                  onChange={(value) =>
                    updateField("startTimeline", value as FranchiseStartTimeline)
                  }
                />
              </div>

              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={form.consentToContact}
                  disabled={pending}
                  onCheckedChange={(value) =>
                    updateField("consentToContact", value === true)
                  }
                  className="mt-0.5"
                />
                <span>
                  I agree that Chaaya can contact me about this franchise
                  enquiry. *
                </span>
              </label>

              <Button
                type="submit"
                className="bg-[#8B5E3C] hover:bg-[#744C31]"
                disabled={pending}
              >
                {pending ? "Submitting…" : "Submit enquiry"}
              </Button>
            </div>
          )}
        </form>

        <aside className="space-y-4 text-sm text-muted-foreground">
          {settings?.showroomAddress && (
            <div>
              <p className="font-medium text-[#3D2B1F]">Showroom</p>
              <p className="mt-1 whitespace-pre-line">
                {settings.showroomAddress}
              </p>
            </div>
          )}
          {settings?.email && (
            <div>
              <p className="font-medium text-[#3D2B1F]">Email</p>
              <a
                href={`mailto:${settings.email}`}
                className="mt-1 inline-block hover:text-foreground"
              >
                {settings.email}
              </a>
            </div>
          )}
          {settings?.whatsapp && (
            <div>
              <p className="font-medium text-[#3D2B1F]">WhatsApp</p>
              <a
                href={whatsappHref(settings.whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block hover:text-foreground"
              >
                {formatPhone(settings.whatsapp)}
              </a>
            </div>
          )}
          <p>
            Looking for a role instead?{" "}
            <Link
              to="/shop/careers"
              className="font-medium text-[#8B5E3C] hover:underline"
            >
              See open positions
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
