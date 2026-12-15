import React, { useState, useEffect } from 'react';
import {
  FileText,
  X,
  Save,
  Printer,
  Car,
  User,
  Calendar,
  Gauge,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Building2,
  Phone,
  Fuel,
  FileSignature,
} from 'lucide-react';
import { AssignmentOrder, Vehicle, Driver, UserSession } from '../types.js';

interface CreateAssignmentOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  drivers: Driver[];
  preselectedVehicle?: Vehicle | null;
  userSession?: UserSession;
  onCreated: (order: AssignmentOrder) => void;
}

export const CreateAssignmentOrderModal: React.FC<CreateAssignmentOrderModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  drivers,
  preselectedVehicle,
  userSession,
  onCreated,
}) => {
  const eligibleVehicles = vehicles.filter(
    (v) => v.status !== 'retired' && v.operationalMissionStatus !== 'reforme'
  );

  const initialVehicle = preselectedVehicle || eligibleVehicles[0] || vehicles[0];

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(initialVehicle?.id || '');
  const [beneficiaryMode, setBeneficiaryMode] = useState<'driver' | 'custom'>(
    drivers.length > 0 ? 'driver' : 'custom'
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    initialVehicle?.driverId || drivers[0]?.id || ''
  );

  const [beneficiaryName, setBeneficiaryName] = useState<string>(initialVehicle?.driverName || '');
  const [beneficiaryRole, setBeneficiaryRole] = useState<string>('Chauffeur / Conducteur Titulaire');
  const [beneficiaryDepartment, setBeneficiaryDepartment] = useState<string>('Direction des Moyens Généraux');
  const [beneficiaryPhone, setBeneficiaryPhone] = useState<string>(initialVehicle?.driverPhone || '');
  const [beneficiaryLicenseNumber, setBeneficiaryLicenseNumber] = useState<string>('');
  const [beneficiaryLicenseCategory, setBeneficiaryLicenseCategory] = useState<string>('B');

  const [assignmentType, setAssignmentType] = useState<AssignmentOrder['assignmentType']>('permanente');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>('');
  const [odometerStartKm, setOdometerStartKm] = useState<number>(initialVehicle?.mileage || 0);
  const [fuelAllowanceMonthlyLiters, setFuelAllowanceMonthlyLiters] = useState<string>('');
  const [purpose, setPurpose] = useState<string>(
    'Affectation de véhicule de service dans le cadre des activités professionnelles de la structure.'
  );
  const [vehicleConditionNotes, setVehicleConditionNotes] = useState<string>(
    'Véhicule remis propre, en bon état mécanique et carrosserie vérifiée contradictoirement.'
  );
  const [usageConditions, setUsageConditions] = useState<string>(
    "Le bénéficiaire s'engage à respecter le Code de la route algérien, les échéances d'entretien préventif, l'interdiction de prêt à un tiers non autorisé et la déclaration immédiate de tout incident ou anomalie au Responsable du Parc."
  );

  const [checklist, setChecklist] = useState({
    carteGrise: true,
    assurance: true,
    controleTechnique: true,
    vignette: true,
    roueSecoursEtCric: true,
    extincteurEtTriangle: true,
    doubleCles: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const v = preselectedVehicle || eligibleVehicles[0] || vehicles[0];
    if (v) {
      setSelectedVehicleId(v.id);
      setOdometerStartKm(v.mileage || 0);
      const matchedDriver = drivers.find((d) => d.id === v.driverId || d.name === v.driverName);
      if (matchedDriver) {
        setBeneficiaryMode('driver');
        setSelectedDriverId(matchedDriver.id);
        setBeneficiaryName(matchedDriver.name);
        setBeneficiaryPhone(matchedDriver.phone);
        setBeneficiaryDepartment(matchedDriver.department || 'Direction des Moyens Généraux');
        setBeneficiaryLicenseNumber(matchedDriver.licenseNumber || '');
        setBeneficiaryLicenseCategory(matchedDriver.licenseCategories?.join(', ') || 'B');
      } else if (drivers.length > 0) {
        setBeneficiaryMode('driver');
        setSelectedDriverId(drivers[0].id);
        setBeneficiaryName(drivers[0].name);
        setBeneficiaryPhone(drivers[0].phone);
        setBeneficiaryDepartment(drivers[0].department || 'Direction des Moyens Généraux');
        setBeneficiaryLicenseNumber(drivers[0].licenseNumber || '');
        setBeneficiaryLicenseCategory(drivers[0].licenseCategories?.join(', ') || 'B');
      } else {
        setBeneficiaryMode('custom');
        setBeneficiaryName(v.driverName || '');
        setBeneficiaryPhone(v.driverPhone || '');
      }
    }
    setErrorMsg(null);
  }, [isOpen, preselectedVehicle]);

  const handleVehicleChange = (vId: string) => {
    setSelectedVehicleId(vId);
    const v = vehicles.find((item) => item.id === vId);
    if (v) {
      setOdometerStartKm(v.mileage || 0);
    }
  };

  const handleDriverChange = (dId: string) => {
    setSelectedDriverId(dId);
    const d = drivers.find((item) => item.id === dId);
    if (d) {
      setBeneficiaryName(d.name);
      setBeneficiaryPhone(d.phone);
      setBeneficiaryDepartment(d.department || 'Direction des Moyens Généraux');
      setBeneficiaryLicenseNumber(d.licenseNumber || '');
      setBeneficiaryLicenseCategory(d.licenseCategories?.join(', ') || 'B');
    }
  };

  if (!isOpen) return null;

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedVehicle) {
      setErrorMsg('Veuillez sélectionner un véhicule à affecter.');
      return;
    }
    if (!beneficiaryName.trim()) {
      setErrorMsg("Veuillez renseigner le nom et prénom de l'affectataire.");
      return;
    }

    setIsSaving(true);
    try {
      const tenantId =
        localStorage.getItem('dz_fleet_current_tenant') ||
        userSession?.inspectedTenantId ||
        userSession?.tenantId ||
        'tenant-sonatrach';

      const payload: Partial<AssignmentOrder> = {
        assignmentType,
        purpose: purpose.trim(),
        startDate,
        endDate: assignmentType === 'temporaire' && endDate ? endDate : undefined,
        vehicleId: selectedVehicle.id,
        vehiclePlate: selectedVehicle.plate,
        vehicleModel: `${selectedVehicle.make} ${selectedVehicle.model}`,
        vehicleChassisNumber: selectedVehicle.chassisNumber,
        vehicleFuelType: selectedVehicle.fuelType,
        odometerStartKm: Number(odometerStartKm) || selectedVehicle.mileage,
        beneficiaryId: beneficiaryMode === 'driver' ? selectedDriverId : undefined,
        beneficiaryName: beneficiaryName.trim(),
        beneficiaryRole: beneficiaryRole.trim() || 'Affectataire',
        beneficiaryDepartment: beneficiaryDepartment.trim() || 'Direction Générale',
        beneficiaryPhone: beneficiaryPhone.trim(),
        beneficiaryLicenseNumber: beneficiaryLicenseNumber.trim(),
        beneficiaryLicenseCategory: beneficiaryLicenseCategory.trim() || 'B',
        fuelAllowanceMonthlyLiters: fuelAllowanceMonthlyLiters ? Number(fuelAllowanceMonthlyLiters) : undefined,
        handoverChecklist: checklist,
        vehicleConditionNotes: vehicleConditionNotes.trim(),
        usageConditions: usageConditions.trim(),
        signedBy: userSession?.name || 'Responsable du Parc Automobile',
      };

      const res = await fetch('/api/fleet/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'émission de l'ordre d'affectation");

      onCreated(data);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-[#1e2a3f] flex items-center justify-between bg-purple-50/70 dark:bg-purple-950/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
              <FileSignature className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Émettre un Ordre d'Affectation de Véhicule
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Passe automatiquement le véhicule à l'état « Véhicule Affecté » et génère le document officiel imprimable (A4).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1c273e] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Section 1: Véhicule & Odomètre de remise */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] space-y-3">
            <h4 className="text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
              <Car className="w-4 h-4" /> 1. Véhicule à Affecter & Relevé Odomètre
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Véhicule <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => handleVehicleChange(e.target.value)}
                  required
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {eligibleVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plate} — {v.make} {v.model} ({v.mileage.toLocaleString('fr-DZ')} km)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Odomètre à la Remise (km) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Gauge className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={0}
                    required
                    value={odometerStartKm}
                    onChange={(e) => setOdometerStartKm(Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl pl-9 pr-3 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Bénéficiaire / Affectataire */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4" /> 2. Bénéficiaire / Affectataire
              </h4>
              <div className="flex items-center gap-1 bg-white dark:bg-[#121929] p-1 rounded-xl border border-slate-200 dark:border-[#222f47] text-[11px]">
                <button
                  type="button"
                  onClick={() => setBeneficiaryMode('driver')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    beneficiaryMode === 'driver'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  Chauffeur du Parc
                </button>
                <button
                  type="button"
                  onClick={() => setBeneficiaryMode('custom')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    beneficiaryMode === 'custom'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  Cadre / Autre Agent
                </button>
              </div>
            </div>

            {beneficiaryMode === 'driver' && drivers.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sélectionner un Conducteur
                </label>
                <select
                  value={selectedDriverId}
                  onChange={(e) => handleDriverChange(e.target.value)}
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.department} ({d.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nom & Prénom <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={beneficiaryName}
                  onChange={(e) => setBeneficiaryName(e.target.value)}
                  placeholder="Ex: Rachid Benali"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fonction / Poste <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={beneficiaryRole}
                  onChange={(e) => setBeneficiaryRole(e.target.value)}
                  placeholder="Ex: Chef de Service / Conducteur"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Direction / Structure <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={beneficiaryDepartment}
                  onChange={(e) => setBeneficiaryDepartment(e.target.value)}
                  placeholder="Ex: Direction Technique"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Téléphone Mobile
                </label>
                <input
                  type="text"
                  value={beneficiaryPhone}
                  onChange={(e) => setBeneficiaryPhone(e.target.value)}
                  placeholder="+213 5XX XX XX XX"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  N° Permis de Conduire
                </label>
                <input
                  type="text"
                  value={beneficiaryLicenseNumber}
                  onChange={(e) => setBeneficiaryLicenseNumber(e.target.value)}
                  placeholder="Ex: 16/2018/045812"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catégorie Permis
                </label>
                <input
                  type="text"
                  value={beneficiaryLicenseCategory}
                  onChange={(e) => setBeneficiaryLicenseCategory(e.target.value)}
                  placeholder="Ex: B, C"
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Modalités d'Affectation */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] space-y-3">
            <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> 3. Nature, Durée & Motif de l'Affectation
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Type d'Affectation *
                </label>
                <select
                  value={assignmentType}
                  onChange={(e) => setAssignmentType(e.target.value as AssignmentOrder['assignmentType'])}
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="permanente">Affectation Permanente</option>
                  <option value="temporaire">Affectation Temporaire</option>
                  <option value="fonction">Véhicule de Fonction</option>
                  <option value="service">Véhicule de Service</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Date de Prise en Charge *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {assignmentType === 'temporaire' ? 'Date Fin Prévue' : 'Dotation Carburant (L/mois)'}
                </label>
                {assignmentType === 'temporaire' ? (
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                ) : (
                  <input
                    type="number"
                    min={0}
                    placeholder="Optionnel (ex: 150)"
                    value={fuelAllowanceMonthlyLiters}
                    onChange={(e) => setFuelAllowanceMonthlyLiters(e.target.value)}
                    className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Objet / Motif de l'Affectation *
              </label>
              <textarea
                rows={2}
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Section 4: Inventaire de Remise & État des lieux */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] space-y-3">
            <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4" /> 4. Documents de Bord & Accessoires Remis
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                { key: 'carteGrise', label: 'Carte Grise (Original)' },
                { key: 'assurance', label: 'Attestation Assurance' },
                { key: 'controleTechnique', label: 'Contrôle Technique' },
                { key: 'vignette', label: 'Vignette Automobile' },
                { key: 'roueSecoursEtCric', label: 'Roue Secours & Cric' },
                { key: 'extincteurEtTriangle', label: 'Extincteur & Triangle' },
                { key: 'doubleCles', label: 'Double des Clés' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checklist[item.key as keyof typeof checklist]}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Observations / État des Lieux à la Remise
              </label>
              <textarea
                rows={2}
                value={vehicleConditionNotes}
                onChange={(e) => setVehicleConditionNotes(e.target.value)}
                className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Conditions d'Utilisation & Responsabilités
              </label>
              <textarea
                rows={2}
                value={usageConditions}
                onChange={(e) => setUsageConditions(e.target.value)}
                className="w-full bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#1e2a3f]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1c273e] hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/20 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Émission en cours...' : "Valider & Générer l'Ordre d'Affectation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface OfficialAssignmentOrderPrintModalProps {
  order: AssignmentOrder;
  organizationName?: string;
  onClose: () => void;
}

export const OfficialAssignmentOrderPrintModal: React.FC<OfficialAssignmentOrderPrintModalProps> = ({
  order,
  organizationName,
  onClose,
}) => {
  const assignmentTypeLabel: Record<AssignmentOrder['assignmentType'], string> = {
    permanente: 'Affectation Permanente',
    temporaire: 'Affectation Temporaire',
    fonction: 'Véhicule de Fonction',
    service: 'Véhicule de Service',
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        {/* Top Toolbar */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <FileSignature className="w-4 h-4 text-purple-400" />
            <span>Ordre d'Affectation Officiel — Justificatif de prise en charge et contrôle routier</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Imprimer / Enregistrer PDF (A4)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable A4 Administrative Document */}
        <div className="p-8 overflow-y-auto flex-1 bg-white text-black font-serif print:p-0 print:m-0 print:shadow-none">
          {/* Official Header */}
          <div className="text-center border-b-2 border-black pb-4 mb-6">
            <p className="font-bold text-sm tracking-widest uppercase">
              RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE
            </p>
            <p className="text-xs font-bold uppercase mt-1 tracking-wider text-slate-800">
              {organizationName || 'ENTREPRISE / ÉTABLISSEMENT'} • DIRECTION DES MOYENS GÉNÉRAUX & DU PARC AUTOMOBILE
            </p>
          </div>

          {/* Title & Reference */}
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-dashed border-slate-400">
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight font-sans">
                ORDRE D'AFFECTATION DE VÉHICULE
              </h1>
              <p className="text-xs text-slate-600 font-sans mt-0.5">
                Décision officielle de mise à disposition et de prise en charge d'un véhicule du parc
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-base font-bold bg-slate-100 border border-slate-400 px-3 py-1 rounded">
                N° : {order.orderNumber}
              </div>
              <span className="text-[11px] text-slate-600 font-sans">
                Date d'édition : {new Date(order.createdAt || Date.now()).toLocaleDateString('fr-DZ')}
              </span>
            </div>
          </div>

          {/* I & II Grids */}
          <div className="grid grid-cols-2 gap-6 mb-5 font-sans text-xs">
            {/* I. Beneficiary */}
            <div className="border border-slate-300 p-4 rounded-lg bg-slate-50">
              <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                I. BÉNÉFICIAIRE / AFFECTATAIRE
              </h3>
              <div className="space-y-1.5 leading-relaxed">
                <p><strong>Nom & Prénom :</strong> {order.beneficiaryName}</p>
                <p><strong>Fonction / Poste :</strong> {order.beneficiaryRole}</p>
                <p><strong>Direction / Service :</strong> {order.beneficiaryDepartment}</p>
                <p><strong>Téléphone :</strong> {order.beneficiaryPhone || 'Non renseigné'}</p>
                {order.beneficiaryLicenseNumber && (
                  <p>
                    <strong>Permis de Conduire :</strong>{' '}
                    <span className="font-mono">{order.beneficiaryLicenseNumber}</span> (Cat. {order.beneficiaryLicenseCategory || 'B'})
                  </p>
                )}
              </div>
            </div>

            {/* II. Vehicle */}
            <div className="border border-slate-300 p-4 rounded-lg bg-slate-50">
              <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                II. VÉHICULE AFFECTÉ
              </h3>
              <div className="space-y-1.5 leading-relaxed">
                <p>
                  <strong>Immatriculation :</strong>{' '}
                  <span className="font-mono font-bold text-sm">{order.vehiclePlate}</span>
                </p>
                <p><strong>Marque & Modèle :</strong> {order.vehicleModel}</p>
                <p><strong>N° Châssis (VIN) :</strong> <span className="font-mono">{order.vehicleChassisNumber || 'N/A'}</span></p>
                <p>
                  <strong>Odomètre à la Remise :</strong>{' '}
                  <span className="font-mono font-bold">{order.odometerStartKm.toLocaleString('fr-DZ')} km</span>
                </p>
                {order.odometerReturnKm !== undefined && (
                  <p>
                    <strong>Odomètre à la Restitution :</strong>{' '}
                    <span className="font-mono font-bold">{order.odometerReturnKm.toLocaleString('fr-DZ')} km</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* III. Modalités & Motif */}
          <div className="border border-slate-300 p-4 rounded-lg bg-slate-50 mb-5 font-sans text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
              III. MODALITÉS & CADRE DE L'AFFECTATION
            </h3>
            <div className="grid grid-cols-3 gap-4 mb-2">
              <p><strong>Nature :</strong> {assignmentTypeLabel[order.assignmentType]}</p>
              <p><strong>Date de Remise :</strong> {order.startDate}</p>
              <p>
                <strong>Durée / Échéance :</strong>{' '}
                {order.endDate ? `Jusqu'au ${order.endDate}` : 'Durée indéterminée (Permanente)'}
              </p>
            </div>
            {order.fuelAllowanceMonthlyLiters && (
              <p className="mb-1.5">
                <strong>Dotation Carburant Mensuelle Autorisée :</strong> {order.fuelAllowanceMonthlyLiters} Litres / mois
              </p>
            )}
            <p className="leading-relaxed">
              <strong>Objet & Motif :</strong> {order.purpose}
            </p>
          </div>

          {/* IV. Inventaire & État des lieux */}
          <div className="border border-slate-300 p-4 rounded-lg bg-slate-50 mb-5 font-sans text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
              IV. DOCUMENTS DE BORD, ACCESSOIRES REMIS & ÉTAT DES LIEUX
            </h3>
            <div className="grid grid-cols-3 gap-2 mb-2 text-[11px]">
              {[
                { key: 'carteGrise', label: 'Carte Grise (Original)' },
                { key: 'assurance', label: 'Attestation Assurance' },
                { key: 'controleTechnique', label: 'Contrôle Technique' },
                { key: 'vignette', label: 'Vignette Automobile' },
                { key: 'roueSecoursEtCric', label: 'Roue Secours & Cric' },
                { key: 'extincteurEtTriangle', label: 'Extincteur & Triangle' },
                { key: 'doubleCles', label: 'Double des Clés' },
              ].map((item) => {
                const checked = order.handoverChecklist?.[item.key as keyof typeof order.handoverChecklist];
                return (
                  <div key={item.key} className="flex items-center gap-1.5">
                    <span className="font-mono font-bold">{checked ? '[✓]' : '[ ]'}</span>
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
            {order.vehicleConditionNotes && (
              <p className="mt-2 pt-2 border-t border-slate-200">
                <strong>État des lieux constaté :</strong> {order.vehicleConditionNotes}
              </p>
            )}
            {order.usageConditions && (
              <p className="mt-1.5 text-[11px] text-slate-700 italic">
                <strong>Engagements & Conditions :</strong> {order.usageConditions}
              </p>
            )}
          </div>

          {/* V. Double Signature & Cachet */}
          <div className="grid grid-cols-2 gap-6 pt-4 border-t-2 border-black font-sans text-xs">
            <div className="flex flex-col justify-between">
              <div>
                <p className="font-bold uppercase text-xs mb-1">
                  Le Bénéficiaire (Prise en Charge)
                </p>
                <p className="text-[11px] text-slate-600">
                  Je reconnais avoir pris livraison du véhicule ci-dessus ainsi que des documents et accessoires cochés, et m'engage à respecter le règlement du parc automobile.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-dashed border-slate-400">
                <p className="text-[11px] font-semibold">
                  {order.beneficiaryName} — Signature (« Lu et approuvé »)
                </p>
              </div>
            </div>

            <div className="text-center flex flex-col justify-between">
              <div>
                <p className="font-bold uppercase text-xs">
                  Le Responsable du Parc / Moyens Généraux
                </p>
                <p className="text-[11px] text-slate-700">{order.signedBy}</p>
              </div>

              <div className="my-3 flex items-center justify-center gap-4">
                <div className="border-2 border-purple-700 text-purple-700 font-bold text-[11px] uppercase px-3 py-1.5 rounded-full transform -rotate-6 tracking-widest opacity-85">
                  ★ AFFECTATION VALIDÉE ★
                </div>
                <div className="w-12 h-12 border border-black flex items-center justify-center text-[8px] font-mono text-center leading-tight">
                  [QR CODE]
                </div>
              </div>

              <p className="text-[10px] text-slate-500 font-mono">
                Certifié Dz-Fleet AI • Loi 18-07 / ANPDP
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
