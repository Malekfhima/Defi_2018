/**
 * Moteur de risque thermique Solvia.
 * Règle métier principale : air ≥ 45 °C ET hygrométrie ≤ 15 % ⇒ risque de coup
 * de chaleur avec recommandation de reporter le départ.
 */
export const THERMAL_LEVELS = ['low', 'moderate', 'high', 'extreme'];

const clampScore = (value) => Math.max(0, Math.min(100, Math.round(value)));

export function assessThermalRisk(environment = {}, physiology = {}) {
  const airTempC = Number(environment.airTempC ?? 0);
  const soilTempC = Number(environment.soilTempC ?? 0);
  const humidityPct = Number(environment.humidityPct ?? 100);
  const windKmh = Number(environment.windKmh ?? 0);
  const coreTempC = Number(physiology.coreTempC ?? 37);
  const hydrationPct = Number(physiology.hydrationPct ?? 100);
  const heartRateBpm = Number(physiology.heartRateBpm ?? 0);

  let score = 0;
  const flags = [];

  if (airTempC >= 48) score += 65;
  else if (airTempC >= 45) score += 50;
  else if (airTempC >= 40) score += 35;
  else if (airTempC >= 35) score += 18;

  if (humidityPct <= 15) score += 20;
  else if (humidityPct <= 25) score += 10;

  if (soilTempC >= 65) score += 15;
  else if (soilTempC >= 55) score += 8;

  if (windKmh >= 40) score += 5;
  if (coreTempC >= 39.5) score += 25;
  else if (coreTempC >= 38.5) score += 12;

  if (hydrationPct < 60) score += 20;
  else if (hydrationPct < 70) score += 10;

  if (heartRateBpm >= 135) score += 5;

  if (airTempC >= 45 && humidityPct <= 15) {
    flags.push('COUP_DE_CHALEUR');
  }
  if (airTempC >= 45) flags.push('TEMP_AIR_CRITIQUE');
  if (humidityPct <= 15) flags.push('HYGROMETRIE_CRITIQUE');
  if (soilTempC >= 65) flags.push('SOL_SURCHAUFFE');
  if (hydrationPct < 65) flags.push('HYDRATATION_FAIBLE');
  if (coreTempC >= 38.5) flags.push('HYPERTHERMIE');

  score = clampScore(score);

  let thermalLevel = 'low';
  if (score >= 75) thermalLevel = 'extreme';
  else if (score >= 50) thermalLevel = 'high';
  else if (score >= 30) thermalLevel = 'moderate';

  const heatstrokeRisk = airTempC >= 45 && humidityPct <= 15;

  let recommendation;
  if (thermalLevel === 'extreme') {
    recommendation =
      'REPORTER LE DÉPART — activer l’abri thermique, hydratation immédiate et surveillance toutes les 15 min.';
  } else if (thermalLevel === 'high') {
    recommendation =
      'Réduire l’effort, itinéraire ombragé obligatoire, hydratation toutes les 15 min et rappel QrX16 à proximité.';
  } else if (thermalLevel === 'moderate') {
    recommendation =
      'Surveillance renforcée : hydratation toutes les 30 min et contrôle du point de non-retour.';
  } else {
    recommendation = 'Conditions favorables — maintenir le protocole standard de sortie.';
  }

  return {
    thermalLevel,
    thermalScore: score,
    heatstrokeRisk,
    recommendation,
    flags,
  };
}
