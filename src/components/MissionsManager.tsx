import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  MapPin, 
  Calendar, 
  Clock, 
  Car, 
  User, 
  Fuel, 
  Printer, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  QrCode, 
  Building2, 
  DollarSign, 
  ShieldCheck, 
  X, 
  Save, 
  ArrowRight,
  Compass,
  Download,
  Trash2,
  FileSignature,
  RotateCcw,
  Gauge
} from 'lucide-react';
import { MissionOrder, AssignmentOrder, Vehicle, Driver, UserSession } from '../types.js';
import { CreateAssignmentOrderModal, OfficialAssignmentOrderPrintModal } from './AssignmentOrderModal.js';

interface MissionsManagerProps {
  missions: MissionOrder[];
  assignments?: AssignmentOrder[];
  organizationName?: string;
  vehicles: Vehicle[];
  drivers: Driver[];
  onRefreshData: () => void;
  onNavigateTab: (tab: any) => void;
  userSession?: UserSession;
}

export const MissionsManager: React.FC<MissionsManagerProps> = ({
  missions,
  assignments = [],
  organizationName,
  vehicles,
  drivers,
  onRefreshData,
  onNavigateTab,
  userSession,
}) => {
  const [subTab, setSubTab] = useState<'missions' | 'assignments'>('missions');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMissionForPrint, setSelectedMissionForPrint] = useState<MissionOrder | null>(null);
  const [isCreateOAOpen, setIsCreateOAOpen] = useState(false);
  const [selectedOAForPrint, setSelectedOAForPrint] = useState<AssignmentOrder | null>(null);
  const [oaStatusFilter, setOaStatusFilter] = useState<string>('all');

  const canManageOrders =
    userSession?.role === 'fleet_manager' ||
    userSession?.role === 'super_admin' ||
    userSession?.role === 'root';

  // Modal Create Mission state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState('');
  const [departureCity, setDepartureCity] = useState('Alger');
  const [departureWilaya, setDepartureWilaya] = useState('16 - Alger');
  const [destinationCity, setDestinationCity] = useState('Oran');
  const [destinationWilaya, setDestinationWilaya] = useState('31 - Oran');
  const [intermediateStopsText, setIntermediateStopsText] = useState('Blida, Chlef');
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().split('T')[0]);
  const [departureTime, setDepartureTime] = useState('07:00');
  const [returnDate, setReturnDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [returnTime, setReturnTime] = useState('19:00');
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0]?.id || '');
  const [selectedDriverId, setSelectedDriverId] = useState(drivers[0]?.id || '');
  const [estimatedDistanceKm, setEstimatedDistanceKm] = useState<number>(430);
  const [tollFeesDZD, setTollFeesDZD] = useState<number>(900);
  const [perDiemDZD, setPerDiemDZD] = useState<number>(9000);
  const [notes, setNotes] = useState('Autoroute Est-Ouest, port des EPI sur site.');

  // Filtered available vehicles (active or idle)
  const availableVehicles = vehicles.filter(v => v.status === 'active' || v.status === 'idle');
  // Filtered available drivers (available or in duty)
  const availableDrivers = drivers.filter(d => d.status === 'available' || d.status === 'on_mission');

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId) || vehicles[0];
  const selectedDriver = drivers.find(d => d.id === selectedDriverId) || drivers[0];

  // Auto calculate fuel budget
  const pricePerLiter = selectedVehicle?.fuelType === 'diesel' ? 29.01 : selectedVehicle?.fuelType === 'essence' ? 45.62 : 9.00;
  const consumptionL100 = selectedVehicle?.averageConsumption || 7.0;
  const estimatedFuelLiters = Math.round((estimatedDistanceKm / 100) * consumptionL100);
  const estimatedFuelBudgetDZD = Math.round(estimatedFuelLiters * pricePerLiter);
  const totalBudgetDZD = estimatedFuelBudgetDZD + Number(tollFeesDZD) + Number(perDiemDZD);

  const handleOpenCreate = () => {
    setTitle('Mission de Transport & Déplacement Professionnel');
    setPurpose('Supervision technique et acheminement de matériel sur site client.');
    setDepartureCity('Alger');
    setDepartureWilaya('16 - Alger');
    setDestinationCity('Hassi Messaoud');
    setDestinationWilaya('30 - Ouargla');
    setIntermediateStopsText('Djelfa, Ghardaïa, Ouargla');
    setEstimatedDistanceKm(820);
    setTollFeesDZD(1600);
    setPerDiemDZD(18000);
    setNotes('Emprunter la RN1 Transsaharienne puis RN49. Signalisation obligatoire aux postes de contrôle de la Gendarmerie.');
    setIsCreateModalOpen(true);
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    const intermediateStops = intermediateStopsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      purpose: purpose.trim(),
      departureCity: departureCity.trim(),
      departureWilaya: departureWilaya.trim(),
      destinationCity: destinationCity.trim(),
      destinationWilaya: destinationWilaya.trim(),
      intermediateStops,
      departureDate,
      departureTime,
      returnDate,
      returnTime,
      vehicleId: selectedVehicle?.id || 'v-1',
      vehiclePlate: selectedVehicle?.plate || '04512-118-16',
      vehicleModel: `${selectedVehicle?.make} ${selectedVehicle?.model}`,
      driverId: selectedDriver?.id || 'd-1',
      driverName: selectedDriver?.name || 'Conducteur',
      driverPhone: selectedDriver?.phone || '',
      driverLicenseNumber: selectedDriver?.licenseNumber || 'ALG-00000-B',
      driverLicenseCategory: selectedDriver?.licenseCategories.join(', ') || 'B',
      estimatedDistanceKm: Number(estimatedDistanceKm),
      estimatedFuelBudgetDZD,
      tollFeesDZD: Number(tollFeesDZD),
      perDiemDZD: Number(perDiemDZD),
      totalBudgetDZD,
      status: 'approved',
      signedBy: 'Directeur des Moyens Généraux',
      signedAt: new Date().toISOString(),
      officialSeal: true,
      notes: notes.trim(),
    };

    try {
      const tenantId =
        localStorage.getItem('dz_fleet_current_tenant') ||
        userSession?.inspectedTenantId ||
        userSession?.tenantId ||
        'tenant-sonatrach';

      const res = await fetch('/api/fleet/missions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setIsCreateModalOpen(false);
        onRefreshData();
      }
    } catch (err) {
      console.error('Failed to create mission:', err);
    }
  };

  const handleStatusChange = async (missionId: string, newStatus: MissionOrder['status']) => {
    try {
      await fetch(`/api/fleet/missions/${missionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      onRefreshData();
    } catch (err) {
      console.error('Failed to update mission status:', err);
    }
  };

  const handleDeleteMission = async (missionId: string, orderNumber: string) => {
    if (!window.confirm(`Supprimer l'ordre de mission ${orderNumber} ?`)) return;
    try {
      await fetch(`/api/fleet/missions/${missionId}`, { method: 'DELETE' });
      onRefreshData();
    } catch (err) {
      console.error('Failed to delete mission:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReturnOA = async (oa: AssignmentOrder) => {
    const returnKmStr = window.prompt(
      `Restitution du véhicule ${oa.vehiclePlate} (${oa.orderNumber}).\nKilométrage odomètre au retour (km) :`,
      String(oa.odometerStartKm)
    );
    if (returnKmStr === null) return;
    const odometerReturnKm = Number(returnKmStr) || oa.odometerStartKm;
    try {
      const tenantId =
        localStorage.getItem('dz_fleet_current_tenant') ||
        userSession?.inspectedTenantId ||
        userSession?.tenantId ||
        'tenant-sonatrach';
      await fetch(`/api/fleet/assignments/${oa.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': tenantId },
        body: JSON.stringify({ status: 'returned', odometerReturnKm }),
      });
      onRefreshData();
    } catch (err) {
      console.error('Failed to return assignment order:', err);
    }
  };

  const handleDeleteOA = async (id: string) => {
    if (!window.confirm("Supprimer définitivement cet ordre d'affectation ?")) return;
    try {
      await fetch(`/api/fleet/assignments/${id}`, { method: 'DELETE' });
      onRefreshData();
    } catch (err) {
      console.error('Failed to delete assignment order:', err);
    }
  };

  const filteredAssignments = assignments.filter((oa) => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      oa.orderNumber.toLowerCase().includes(q) ||
      oa.vehiclePlate.toLowerCase().includes(q) ||
      oa.vehicleModel.toLowerCase().includes(q) ||
      oa.beneficiaryName.toLowerCase().includes(q) ||
      oa.beneficiaryDepartment.toLowerCase().includes(q);
    const matchesStatus = oaStatusFilter === 'all' || oa.status === oaStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredMissions = missions.filter(m => {
    const matchesSearch =
      m.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.driverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.vehiclePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.destinationCity.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalFuelBudget = missions.reduce((acc, m) => acc + m.estimatedFuelBudgetDZD, 0);
  const totalMissionsBudget = missions.reduce((acc, m) => acc + m.totalBudgetDZD, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" />
              Réglementation Routière Algérienne
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Ordres de Mission & Ordres d'Affectation Officiels
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
            Édition et impression des Ordres de Mission (trajets ponctuels) et des Ordres d'Affectation (véhicules affectés)
          </p>
        </div>

        {canManageOrders ? (
          <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
            <button
              onClick={() => setIsCreateOAOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <FileSignature className="w-4 h-4" />
              Créer un Ordre d'Affectation
            </button>
            {userSession?.role === 'fleet_manager' && (
              <button
                onClick={handleOpenCreate}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Créer un Ordre de Mission
              </button>
            )}
          </div>
        ) : (
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>Mode Consultation & Audit</span>
          </div>
        )}
      </div>

      {/* Sélecteur d'onglets : Ordres de Mission vs Ordres d'Affectation */}
      <div className="flex items-center gap-2 bg-white dark:bg-[#121929] p-1.5 rounded-2xl border border-slate-200/90 dark:border-[#222f47] w-fit shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('missions')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            subTab === 'missions'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1c273e]'
          }`}
        >
          <FileText className="w-4 h-4" />
          Ordres de Mission ({missions.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('assignments')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            subTab === 'assignments'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1c273e]'
          }`}
        >
          <FileSignature className="w-4 h-4" />
          Ordres d'Affectation ({assignments.length})
        </button>
      </div>

      {subTab === 'assignments' ? (
        <div className="space-y-4">
          {/* Barre de recherche & filtre OA */}
          <div className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par N° OA, matricule, bénéficiaire ou direction..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex items-center gap-2">
              {[
                { id: 'all', label: 'Tous' },
                { id: 'active', label: 'Actifs' },
                { id: 'returned', label: 'Restitués' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setOaStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    oaStatusFilter === st.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 dark:bg-[#1c273e] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-2xl p-10 text-center space-y-3">
              <FileSignature className="w-10 h-10 text-purple-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Aucun Ordre d'Affectation enregistré
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Tout véhicule passé à l'état « Véhicule Affecté » dispose d'un Ordre d'Affectation officiel imprimable au format A4.
              </p>
              {canManageOrders && (
                <button
                  type="button"
                  onClick={() => setIsCreateOAOpen(true)}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Émettre un Ordre d'Affectation
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAssignments.map((oa) => (
                <div
                  key={oa.id}
                  className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/30 px-2.5 py-0.5 rounded-lg">
                          {oa.orderNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                            oa.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {oa.status === 'active' ? 'Affectation Active' : oa.status === 'returned' ? 'Véhicule Restitué' : 'Annulé'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                        {oa.vehiclePlate} — {oa.vehicleModel}
                      </h4>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">
                      {oa.assignmentType}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-[#0c121e] p-3 rounded-xl border border-slate-100 dark:border-[#1e2a3f]">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Bénéficiaire</span>
                      <strong className="text-slate-900 dark:text-white">{oa.beneficiaryName}</strong>
                      <span className="block text-[10px] text-slate-500">{oa.beneficiaryDepartment}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Prise en charge & Odomètre</span>
                      <strong className="text-slate-900 dark:text-white">{oa.startDate}</strong>
                      <span className="block text-[10px] font-mono text-purple-600 dark:text-purple-400">
                        Remise : {oa.odometerStartKm.toLocaleString('fr-DZ')} km
                        {oa.odometerReturnKm ? ` → Retour : ${oa.odometerReturnKm.toLocaleString('fr-DZ')} km` : ''}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{oa.purpose}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#1e2a3f] gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedOAForPrint(oa)}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Imprimer / Voir OA (A4)
                    </button>
                    <div className="flex items-center gap-1.5">
                      {canManageOrders && oa.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleReturnOA(oa)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1c273e] hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restituer
                        </button>
                      )}
                      {canManageOrders && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOA(oa.id)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                          title="Supprimer l'ordre d'affectation"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* Bannière d'avertissement Moindre Privilège pour le Super Admin */}
      {userSession?.role === 'super_admin' && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <strong>Gouvernance & Moindre Privilège (Loi 18-07) : </strong>
            En tant que Super Administrateur (DSI), ce module est accessible en <strong>consultation et audit</strong>. La création opérationnelle d'Ordres de Mission est strictement réservée au <strong>Gestionnaire de Flotte</strong>.
          </div>
        </div>
      )}

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Missions Totales</span>
          <div className="mt-1 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{missions.length}</span>
            <span className="text-xs text-slate-400 dark:text-slate-400">enregistrées</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">En Cours / Approuvées</span>
          <div className="mt-1 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-sky-600 dark:text-sky-400 tracking-tight">
              {missions.filter(m => m.status === 'in_progress' || m.status === 'approved').length}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-400">sur la route</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Budget Carburant Prévu</span>
          <div className="mt-1 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-tight">
              {totalFuelBudget.toLocaleString('fr-DZ')}
            </span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">DA</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Budget Missions Global</span>
          <div className="mt-1 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight">
              {totalMissionsBudget.toLocaleString('fr-DZ')}
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">DA</span>
          </div>
          <span className="text-[10px] text-slate-400 dark:text-slate-400">Inclus carburant + péages + per diem</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-4 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="N° OM, destination, chauffeur, véhicule..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center bg-slate-100 dark:bg-[#0c121e] p-1 rounded-xl border border-slate-200 dark:border-[#1e2a3f] text-xs">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              statusFilter === 'all' ? 'bg-white dark:bg-[#1c273e] text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tous ({missions.length})
          </button>
          <button
            onClick={() => setStatusFilter('in_progress')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              statusFilter === 'in_progress' ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-600/30 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            En Cours
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              statusFilter === 'approved' ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-600/30 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Validés
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              statusFilter === 'completed' ? 'bg-slate-200 text-slate-800 dark:bg-[#1c273e] dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Terminés
          </button>
        </div>
      </div>

      {/* Missions List */}
      <div className="space-y-4">
        {filteredMissions.map((mission) => {
          return (
            <div
              key={mission.id}
              className="bg-white dark:bg-[#121929] border border-slate-200/90 dark:border-[#222f47] rounded-2xl p-5 shadow-xs dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_1px_0_0_rgba(255,255,255,0.06)_inset] hover:border-emerald-500/40 dark:hover:border-emerald-500/50 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2.5 flex-1">
                {/* Header row */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-black text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60 px-3 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30">
                    {mission.orderNumber}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                    mission.status === 'in_progress'
                      ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40 animate-pulse'
                      : mission.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                      : mission.status === 'completed'
                      ? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1c273e] dark:text-slate-300 dark:border-[#222f47]'
                      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40'
                  }`}>
                    {mission.status === 'in_progress' ? 'En Mission' :
                     mission.status === 'approved' ? 'Validé Officiel' :
                     mission.status === 'completed' ? 'Terminé' : 'Brouillon'}
                  </span>
                  <span className="text-xs text-slate-700 dark:text-slate-200 font-bold">
                    {mission.title}
                  </span>
                </div>

                {/* Itinerary route badge */}
                <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 dark:bg-[#0c121e] p-3.5 rounded-xl border border-slate-200/80 dark:border-[#1e2a3f]">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{mission.departureCity} ({mission.departureWilaya})</span>
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />

                  {mission.intermediateStops && mission.intermediateStops.length > 0 && (
                    <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
                      <span>Via {mission.intermediateStops.join(', ')}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <MapPin className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                    <span>{mission.destinationCity} ({mission.destinationWilaya})</span>
                  </div>

                  <span className="ml-auto font-mono text-emerald-700 bg-emerald-100/70 dark:text-emerald-300 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-lg text-xs font-bold border border-emerald-200 dark:border-emerald-500/30">
                    {mission.estimatedDistanceKm} km
                  </span>
                </div>

                {/* Driver & Vehicle & Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                    <span>Chauffeur : <strong className="text-slate-900 dark:text-white font-bold">{mission.driverName}</strong> (Permis {mission.driverLicenseCategory})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Car className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
                    <span>Véhicule : <strong className="font-mono text-slate-900 dark:text-white font-bold">{mission.vehiclePlate}</strong> ({mission.vehicleModel})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>Du {mission.departureDate} ({mission.departureTime}) au {mission.returnDate} ({mission.returnTime})</span>
                  </div>
                </div>
              </div>

              {/* Right side: Budgets & Actions */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-[#1e2a3f]">
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">Budget Total Alloué</span>
                  <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                    {mission.totalBudgetDZD.toLocaleString('fr-DZ')} <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">DA</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Carburant: {mission.estimatedFuelBudgetDZD.toLocaleString('fr-DZ')} DA | Frais: {(mission.tollFeesDZD + mission.perDiemDZD).toLocaleString('fr-DZ')} DA
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {userSession?.role === 'fleet_manager' && mission.status === 'approved' && (
                    <button
                      onClick={() => handleStatusChange(mission.id, 'in_progress')}
                      className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
                    >
                      Démarrer
                    </button>
                  )}
                  {userSession?.role === 'fleet_manager' && mission.status === 'in_progress' && (
                    <button
                      onClick={() => handleStatusChange(mission.id, 'completed')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
                    >
                      Clôturer
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedMissionForPrint(mission)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#1c273e] dark:hover:bg-[#263554] dark:text-white border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Imprimer OM</span>
                  </button>

                  {userSession?.role === 'fleet_manager' ? (
                    <button
                      onClick={() => handleDeleteMission(mission.id, mission.orderNumber)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 font-medium">
                      Lecture Seule
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE MISSION MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#121929] border border-slate-200 dark:border-[#222f47] rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8),0_1px_0_0_rgba(255,255,255,0.06)_inset]">
            <div className="p-6 border-b border-slate-100 dark:border-[#1e2a3f] bg-slate-50/80 dark:bg-[#0c121e] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                    Créer un Ordre de Mission Officiel
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Paramétrage de l'itinéraire, association véhicule/chauffeur et calcul automatique des frais (DA)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-[#1c273e] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMission} className="p-6 space-y-6 overflow-y-auto flex-1 text-slate-800 dark:text-slate-200">
              {/* Section 1: Objet & Intitulé */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  1. Objet & Motif de la Mission
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Intitulé de la Mission <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Livraison d'équipement critique"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Motif Réglementaire / Objet Détaillé <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Maintenance technique base vie pétrolière"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Circuit Logistique & Villes */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> 2. Circuit Logistique & Étapes Autorisées
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ville & Wilaya de Départ
                    </label>
                    <input
                      type="text"
                      required
                      value={departureCity}
                      onChange={(e) => setDepartureCity(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ville & Wilaya de Destination
                    </label>
                    <input
                      type="text"
                      required
                      value={destinationCity}
                      onChange={(e) => setDestinationCity(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Villes et Postes de Transit / Étapes (séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Blida, Chlef, Relizane"
                    value={intermediateStopsText}
                    onChange={(e) => setIntermediateStopsText(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">Mentionné expressément sur l'Ordre de Mission pour les barrages de contrôle.</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Date Départ
                    </label>
                    <input
                      type="date"
                      required
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Heure Départ
                    </label>
                    <input
                      type="time"
                      required
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Date Retour
                    </label>
                    <input
                      type="date"
                      required
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Heure Retour
                    </label>
                    <input
                      type="time"
                      required
                      value={returnTime}
                      onChange={(e) => setReturnTime(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Affectation Dynamique Véhicule + Chauffeur */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-4 h-4" /> 3. Affectation Dynamique (Véhicule & Chauffeur Qualifié)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Véhicule Disponible <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedVehicleId}
                      onChange={(e) => setSelectedVehicleId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    >
                      {availableVehicles.map(v => (
                        <option key={v.id} value={v.id}>
                          {v.plate} — {v.make} {v.model} ({v.fuelType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Chauffeur Affecté <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedDriverId}
                      onChange={(e) => setSelectedDriverId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {availableDrivers.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.name} — Permis {d.licenseCategories.join(', ')} ({d.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 4: Calcul Automatique des Coûts & Budgets en DA */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Fuel className="w-4 h-4" /> 4. Estimation Kilométrique & Budget Prévisionnel (Dinars Algériens)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Distance Estimée (km)
                    </label>
                    <input
                      type="number"
                      value={estimatedDistanceKm}
                      onChange={(e) => setEstimatedDistanceKm(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Frais de Péage Autoroutier (DA)
                    </label>
                    <input
                      type="number"
                      value={tollFeesDZD}
                      onChange={(e) => setTollFeesDZD(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Indemnités de Déplacement / Per Diem (DA)
                    </label>
                    <input
                      type="number"
                      value={perDiemDZD}
                      onChange={(e) => setPerDiemDZD(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-[#0c121e] border border-slate-200 dark:border-[#1e2a3f] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>

                {/* Auto Calculated Summary Card */}
                <div className="bg-slate-50 dark:bg-[#0c121e] p-4 rounded-2xl border border-slate-200 dark:border-[#1e2a3f] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      Carburant estimé : <strong className="text-slate-900 dark:text-white">{estimatedFuelLiters} L</strong> de {selectedVehicle?.fuelType === 'diesel' ? 'Gasoil' : 'Essence'} à {pricePerLiter} DA/L = <strong className="text-amber-600 dark:text-amber-400">{estimatedFuelBudgetDZD.toLocaleString('fr-DZ')} DA</strong>
                    </div>
                    <div>
                      Péage & Per Diem chauffeur : <strong className="text-slate-900 dark:text-white">{(Number(tollFeesDZD) + Number(perDiemDZD)).toLocaleString('fr-DZ')} DA</strong>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Total Budget Mission</span>
                    <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                      {totalBudgetDZD.toLocaleString('fr-DZ')} <span className="text-sm">DA</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Form Footer */}
              <div className="p-4 bg-slate-50/80 dark:bg-[#0c121e] rounded-2xl flex items-center justify-between border border-slate-200 dark:border-[#1e2a3f]">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1c273e] hover:bg-slate-200 dark:hover:bg-[#253452] text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Save className="w-4 h-4" />
                  Valider & Générer l'Ordre de Mission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICIAL PRINTABLE ORDRE DE MISSION MODAL (Algérie Road Control Standards) */}
      {selectedMissionForPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
            {/* Top Toolbar */}
            <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Document officiel pour contrôles Gendarmerie (1055) & Sûreté Nationale (1548)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Imprimer le Document (A4)
                </button>
                <button
                  onClick={() => setSelectedMissionForPrint(null)}
                  className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Content (Styled for Official Algerian Administrative Look) */}
            <div className="p-8 overflow-y-auto flex-1 bg-white text-black font-serif print:p-0 print:m-0 print:shadow-none">
              {/* Official Algerian Republic Header */}
              <div className="text-center border-b-2 border-black pb-4 mb-6">
                <p className="font-bold text-sm tracking-widest uppercase">
                  RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE
                </p>
                <p className="text-xs font-semibold mt-1">
                  MINISTÈRE DES TRANSPORTS & DES TRAVAUX PUBLICS
                </p>
                <p className="text-xs font-bold uppercase mt-1 tracking-wider text-slate-800">
                  ENTREPRISE / ÉTABLISSEMENT PUBLIC • DIRECTION DES MOYENS GÉNÉRAUX & DU PARC
                </p>
              </div>

              {/* Title & Order Reference */}
              <div className="flex items-center justify-between mb-6 pb-2 border-b border-dashed border-slate-400">
                <div>
                  <h1 className="text-2xl font-black uppercase tracking-tight font-sans">
                    ORDRE DE MISSION
                  </h1>
                  <p className="text-xs text-slate-600 font-sans mt-0.5">
                    Réf. Réglementaire : Arrêté interministériel relatif aux autorisations de circulation des flottes
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-base font-bold bg-slate-100 border border-slate-400 px-3 py-1 rounded">
                    N° : {selectedMissionForPrint.orderNumber}
                  </div>
                  <span className="text-[11px] text-slate-600 font-sans">Date d'édition : {new Date().toLocaleDateString('fr-DZ')}</span>
                </div>
              </div>

              {/* Identity & Vehicle Grids */}
              <div className="grid grid-cols-2 gap-6 mb-6 font-sans text-xs">
                {/* Driver Block */}
                <div className="border border-slate-300 p-4 rounded-lg bg-slate-50">
                  <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                    I. CHAUFFEUR DÉSIGNÉ
                  </h3>
                  <div className="space-y-1.5 leading-relaxed">
                    <p><strong>Nom & Prénom :</strong> {selectedMissionForPrint.driverName}</p>
                    <p><strong>N° Permis de Conduire :</strong> <span className="font-mono">{selectedMissionForPrint.driverLicenseNumber}</span></p>
                    <p><strong>Catégories Détenues :</strong> {selectedMissionForPrint.driverLicenseCategory}</p>
                    <p><strong>Téléphone Professionnel :</strong> {selectedMissionForPrint.driverPhone}</p>
                    <p><strong>Rattachement :</strong> Pool Chauffeurs / Moyens Généraux</p>
                  </div>
                </div>

                {/* Vehicle Block */}
                <div className="border border-slate-300 p-4 rounded-lg bg-slate-50">
                  <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                    II. VÉHICULE DE SERVICE AFFECTÉ
                  </h3>
                  <div className="space-y-1.5 leading-relaxed">
                    <p><strong>Immatriculation (Matricule) :</strong> <span className="font-mono font-bold text-sm">{selectedMissionForPrint.vehiclePlate}</span></p>
                    <p><strong>Marque & Type :</strong> {selectedMissionForPrint.vehicleModel}</p>
                    <p><strong>Statut Administratif :</strong> En règle (Assurance & Contrôle Technique à jour)</p>
                    <p><strong>Ravitaillement :</strong> Carte Carburant Naftal Entreprise</p>
                  </div>
                </div>
              </div>

              {/* Itinerary & Circuit Block */}
              <div className="border border-slate-300 p-4 rounded-lg bg-slate-50 mb-6 font-sans text-xs">
                <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                  III. ITINÉRAIRE AUTORISÉ & ÉTAPES RÉGLEMENTAIRES
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-2">
                  <div>
                    <p><strong>Point de Départ :</strong> {selectedMissionForPrint.departureCity} ({selectedMissionForPrint.departureWilaya})</p>
                    <p><strong>Date & Heure de Départ :</strong> {selectedMissionForPrint.departureDate} à {selectedMissionForPrint.departureTime}</p>
                  </div>
                  <div>
                    <p><strong>Lieu de Destination :</strong> {selectedMissionForPrint.destinationCity} ({selectedMissionForPrint.destinationWilaya})</p>
                    <p><strong>Date & Heure de Retour Prévue :</strong> {selectedMissionForPrint.returnDate} à {selectedMissionForPrint.returnTime}</p>
                  </div>
                </div>
                {selectedMissionForPrint.intermediateStops && selectedMissionForPrint.intermediateStops.length > 0 && (
                  <p className="mt-1">
                    <strong>Villes et Postes de Transit Autorisés :</strong> {selectedMissionForPrint.intermediateStops.join(' — ')}
                  </p>
                )}
                <p className="mt-1">
                  <strong>Distance Prévisionnelle Aller-Retour :</strong> {selectedMissionForPrint.estimatedDistanceKm} km
                </p>
              </div>

              {/* Mission Purpose */}
              <div className="border border-slate-300 p-4 rounded-lg bg-slate-50 mb-6 font-sans text-xs">
                <h3 className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
                  IV. OBJET & MOTIF OFFICIEL DE LA MISSION
                </h3>
                <p className="leading-relaxed">
                  {selectedMissionForPrint.purpose}
                </p>
                {selectedMissionForPrint.notes && (
                  <p className="text-slate-600 mt-1 italic">
                    Instructions spécifiques : {selectedMissionForPrint.notes}
                  </p>
                )}
              </div>

              {/* Regulatory Notice & Signatures */}
              <div className="grid grid-cols-2 gap-6 pt-4 border-t-2 border-black font-sans text-xs">
                <div>
                  <p className="font-bold text-[11px] uppercase text-slate-700 mb-1">
                    Réquisition & Contrôle Routier :
                  </p>
                  <p className="text-[10px] text-slate-600 leading-tight">
                    Les officiers et sous-officiers de la Gendarmerie Nationale, les fonctionnaires de la Sûreté Nationale et les agents de contrôle des transports sont priés de prêter aide et assistance au porteur du présent ordre de mission en cas de besoin.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="w-14 h-14 border border-black flex items-center justify-center text-[9px] font-mono text-center">
                      [QR CODE SÉCURISÉ]
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Certifié Dz-Fleet AI<br />
                      Loi 18-07 / ANPDP
                    </span>
                  </div>
                </div>

                <div className="text-center flex flex-col justify-between">
                  <div>
                    <p className="font-bold uppercase text-xs">
                      Pour le Directeur Général,
                    </p>
                    <p className="text-xs text-slate-700">
                      Le Directeur des Moyens Généraux & de la Mobilité
                    </p>
                  </div>

                  <div className="my-3 flex items-center justify-center">
                    <div className="border-2 border-red-700 text-red-700 font-bold text-xs uppercase px-4 py-2 rounded-full transform -rotate-6 tracking-widest opacity-80">
                      ★ CACHET OFFICIEL DIRECTION ★
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 italic">
                    Signature & Visa Réglementaire
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal Création Ordre d'Affectation */}
      {isCreateOAOpen && (
        <CreateAssignmentOrderModal
          isOpen={isCreateOAOpen}
          onClose={() => setIsCreateOAOpen(false)}
          vehicles={vehicles}
          drivers={drivers}
          userSession={userSession}
          onCreated={(createdOrder) => {
            onRefreshData();
            setSubTab('assignments');
            setSelectedOAForPrint(createdOrder);
          }}
        />
      )}

      {/* Modal Impression Ordre d'Affectation Officiel (A4) */}
      {selectedOAForPrint && (
        <OfficialAssignmentOrderPrintModal
          order={selectedOAForPrint}
          organizationName={organizationName}
          onClose={() => setSelectedOAForPrint(null)}
        />
      )}
    </div>
  );
};
