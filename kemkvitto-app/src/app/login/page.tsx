import LandingPage from "@/components/LandingPage";
import { fetchEurRates } from "@/lib/local-price";
import { detectedCountryCode } from "@/lib/visitor-country";

export default async function LoginPage() {
  const detectedCountry = await detectedCountryCode();
  const rates = await fetchEurRates();
  return <LandingPage detectedCountry={detectedCountry} rates={rates} />;
}
