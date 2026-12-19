export type UserRole = 
  | 'root'
  | 'super_admin' 
  | 'fleet_manager' 
  | 'maintenance_lead' 
  | 'controller' 
  | 'driver';

export type InsuranceDeclarationMethod = 'distance' | 'presence' | 'mixte';
export type MaintenanceServiceType = 'interne' | 'externe' | 'mixte';

export interface Tenant {
  id: string; // ex: 'tenant-sonatrach', 'tenant-cevital', 'tenant-cosider'
  tenantCode: string; // Code identifiant unique communiqué aux utilisateurs (ex: 'SONATRACH-001')
  name: string; // Nom légal de l'entreprise ou filiale
  slug: string; // Code court normalisé (ex: 'sonatrach', 'cevital', 'cosider')
  companyType: string; // Secteur d'activité (Pétrole & Gaz, Agro-Alimentaire, BTPH)
  wilaya: string; // Wilaya de rattachement administratif
  nif: string; // Numéro d'Identification Fiscale
  nis: string; // Numéro d'Identification Statistique
  rc: string; // Registre de Commerce
  address: string; // Siège social ou base opérationnelle de la société
  phone: string; // Contact standard
  email: string; // Email officiel
  logoUrl?: string; // Logo entreprise ou icône
  brandColor?: string; // Couleur thématique de l'entreprise
  plan: 'enterprise' | 'sovereign_on_premise' | 'standard';
  status: 'active' | 'suspended';
  createdAt: string;

  // 1. Informations Gestionnaire du Parc
  fleetManagerName?: string; // Nom et prénom du gestionnaire du parc
  fleetManagerLandline?: string; // Numéro de téléphone fixe
  fleetManagerMobile?: string; // Numéro de téléphone mobile
  fleetManagerEmail?: string; // Email personnel/professionnel du gestionnaire

  // 2. Références Assurance Flotte & Incidents
  insuranceName?: string; // Nom de l'assurance (CAAT, SAA, CASH, CIAR, etc.)
  insuranceAddress?: string; // Adresse de l'agence d'assurance
  insurancePhone?: string; // Téléphone de l'assurance
  insuranceContactName?: string; // Nom et prénom du gestionnaire de compte assurance
  insurancePolicyNumber?: string; // Numéro de police / contrat d'assurance lié à la société
  insuranceDeclarationMethod?: InsuranceDeclarationMethod; // Moyen de déclarer les sinistres (distance, presence, mixte)

  // 3. Service & Ateliers de Maintenance
  maintenanceType?: MaintenanceServiceType; // Service maintenance (interne, externe, mixte)
  maintenanceAddress?: string; // Adresse de l'atelier / service de maintenance
  maintenanceLeadName?: string; // Nom et prénom du responsable de maintenance
  maintenanceLandline?: string; // Numéro téléphone fixe
  maintenanceMobile?: string; // Numéro téléphone mobile
  maintenanceEmail?: string; // Email du responsable de maintenance
}

export interface TenantUser {
  id: string;
  tenantId: string; // ex: 'tenant-sonatrach' ou 'root'
  email: string; // Identifiant de connexion (ex: SuperAdmin@sonatrach.com)
  name: string; // Nom complet (Nom et Prénom)
  role: UserRole;
  department: string;
  phone?: string;
  mobilePhone?: string; // Téléphone mobile (A2F & alertes)
  landlinePhone?: string; // Téléphone fixe (bureau flotte)
  passwordHash?: string; // Mot de passe chiffré/sécurisé
  hasCustomPassword: boolean; // True si l'utilisateur a défini son propre mot de passe
  passwordResetToken?: string; // Token d'activation ou de réinitialisation généré par Root
  passwordResetExpires?: string; // Date d'expiration du token
  status: 'active' | 'pending_password' | 'suspended';
  createdAt: string;
  lastLoginAt?: string;
}

export interface TenantBackupPayload {
  version: string;
  exportedAt: string;
  checksum: string;
  source: string;
  tenant: Tenant;
  users: TenantUser[];
  vehicles: Vehicle[];
  drivers: Driver[];
  prepaidFuelCards: PrepaidFuelCard[];
  fuelVouchers: FuelVoucher[];
  fuelLogs: FuelLog[];
  interventions: VehicleIntervention[];
  missionOrders: MissionOrder[];
  assignmentOrders?: AssignmentOrder[];
  maintenanceRecords: MaintenanceRecord[];
  accidentClaims: AccidentClaim[];
  alerts: FleetAlert[];
  activityLogs: SovereignActivityLog[];
}

export interface TenantBackupSummary {
  id: string;
  tenantId: string;
  tenantName: string;
  createdAt: string;
  checksum: string;
  recordsCount: {
    vehicles: number;
    drivers: number;
    interventions: number;
    fuelLogs: number;
    users: number;
  };
  sizeKb: number;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isRoot?: boolean; // Vrai si compte Root plateforme
  inspectedTenantId?: string; // ID du tenant actuellement inspecté par le superviseur Root
  inspectedTenantName?: string; // Nom du tenant inspecté
  tenantId?: string; // ID du tenant d'appartenance
  tenantName?: string; // Nom de l'entreprise du tenant
  twoFactorEnabled: boolean;
  twoFactorVerified: boolean;
  department: string;
}

export interface TireCondition {
  frontLeft: number; // 0 to 100% wear / health
  frontRight: number;
  rearLeft: number;
  rearRight: number;
  lastInspectionDate?: string;
  notes?: string;
}

export type InsuranceCompany = 'CAAT' | 'SAA' | 'CASH' | 'CIAR' | '2A' | 'GAM' | 'Autre';

// Types spécifiques Véhicules & Réglementation Transport (Décret 04-381 / Code de la route algérien)
export type VehicleCategory = 'VP' | 'VU' | 'PL' | 'SM' | 'Bus';
// VP: Véhicule Particulier (Tourisme)
// VU: Véhicule Utilitaire (< 3.5 T)
// PL: Poids Lourd (> 3.5 T)
// SM: Semi-Remorque (Tracteur + Remorque articulée)
// Bus: Transport en commun / Voyageurs

export type OperationalMissionStatus = 
  | 'reserve_depot'    // 1. En Réserve au Dépôt (Disponible pour affectation)
  | 'vehicule_affecte' // 2. Véhicule Affecté (Sous Ordre d'Affectation officiel)
  | 'en_mission'        // 3. En Mission Active (Sorti / Roulant sur trajet réglementé)
  | 'retour_mission'    // 4. Retour de Mission (Rentré au parc / Débriefing)
  | 'maintenance'       // 5. En Révision Atelier (Immobilisé entretien préventif)
  | 'sinistre'          // 6. En Sinistre (Immobilisé suite à accident / constat)
  | 'reforme';          // 7. Réforme Administrative (Déclassé / Hors service)

export type DrivetrainConfig = '4x2' | '4x4' | '6x2' | '6x4' | '8x4' | '8x8';

export type TransmissionType = 'Manuelle' | 'Automatique' | 'Robotisée';

export interface Vehicle {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  plate: string; // e.g. "04512-118-16" (Wilaya 16 - Alger)
  make: string;
  model: string;
  year: number; // Année de mise en circulation
  registrationYear?: number; // Année d'immatriculation officielle (carte grise)
  driverId: string;
  driverName: string;
  driverPhone: string;
  fuelType: 'diesel' | 'essence' | 'gpl';
  status: 'active' | 'maintenance' | 'accident' | 'idle' | 'retired';
  mileage: number; // in km
  tankCapacityLiters: number;
  averageConsumption: number; // L/100km
  lastServiceKm: number;
  nextServiceKm: number;
  serviceIntervalKm?: number; // Périodicité de vidange définie par le gestionnaire de parc pour ce véhicule (en km, ex: 12000)
  insuranceCompany?: InsuranceCompany;
  insuranceExpiry: string; // YYYY-MM-DD
  technicalControlExpiry: string; // YYYY-MM-DD
  vignetteYear: number;
  tires?: TireCondition;
  chassisNumber?: string;
  wilayaCode?: string;

  // 1. État du véhicule affecté / sortie des missions
  operationalMissionStatus?: OperationalMissionStatus;

  // 2. Caractéristiques du moteur (Cylindrée, nombre de cylindres)
  engineDisplacement?: string; // ex: "1.6L 16V", "2.8L D-4D", "12.0L Turbo Diesel"
  engineCylinders?: number;     // ex: 4, 6, 8

  // 3. Boîte de vitesses (Type auto/manuel, nombre de vitesses)
  transmissionType?: TransmissionType;
  transmissionGears?: number; // ex: 5, 6, 8, 12, 16 rapports

  // 4. Traction / Essieux (4x2, 4x4, 6x2, 6x4, 8x4, 8x8)
  drivetrain?: DrivetrainConfig;

  // 5. Carte grise numérisée (Upload / Prévisualisation document officiel)
  registrationDocUrl?: string;

  // 6. Coût d'acquisition du véhicule (en Dinars Algériens DZD)
  acquisitionCostDZD?: number;

  // Coût cumulé d'entretien & interventions mécaniques (en Dinars Algériens DZD)
  totalMaintenanceCostDZD?: number;

  // 7. Usure des pneumatiques selon le kilométrage
  lastTireChangeKm?: number;   // Kilométrage lors du dernier remplacement
  tireLifespanKm?: number;     // Durée de vie préconisée (ex: 50 000 km VP/VU, 80 000 km PL)
  tireWearPercentage?: number; // % d'usure kilométrique calculé

  // 8. Type de véhicule (VP, VU, PL, SM, Bus) et caractéristiques de charge
  vehicleCategory?: VehicleCategory;
  enginePowerHP?: number; // Puissance moteur (chevaux DIN / ch)
  ptacKg?: number;        // Poids Total Autorisé en Charge (kg)
  ptraKg?: number;        // Poids Total Roulant Autorisé (kg)
  payloadKg?: number;     // Charge Utile (kg)
}

export type DriverStatus = 'available' | 'on_mission' | 'on_leave' | 'in_training';
export type LicenseCategory = 'B' | 'C' | 'D' | 'E' | 'transport_commun';
export type EducationLevel = 'Primaire' | 'Moyen' | 'Secondaire' | 'Universitaire';

export interface DriverComment {
  id: string;
  text: string;
  date: string; // ISO 8601 string (date et heure précises d'insertion)
  author?: string; // Nom de l'auteur du commentaire
  authorRole?: string; // Rôle (ex: fleet_manager)
}

export interface Driver {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  name: string;
  phone: string;
  email?: string;
  wilaya: string;
  address?: string; // 4. Adresse de résidence
  birthDate?: string; // 1. Date de naissance (YYYY-MM-DD)
  educationLevel?: EducationLevel; // 2. Niveau d'instruction (Primaire, Moyen, Secondaire, Universitaire)
  photo?: string; // 3. Photo du conducteur (base64 Data URL)
  licenseNumber: string;
  licenseCategories: LicenseCategory[];
  licenseExpiry: string; // YYYY-MM-DD
  licenseDocument?: string; // 5. Numérisation/Photo du permis de conduire (base64)
  medicalCheckupExpiry: string; // YYYY-MM-DD (visites médicales professionnelles)
  medicalCheckupStatus: 'valid' | 'expiring_soon' | 'expired';
  assignedVehiclePlate: string;
  status: DriverStatus;
  department: string; // e.g. "Direction Logistique & Approvisionnement"
  hiringDate: string; // YYYY-MM-DD
  avatar?: string;
  bloodGroup?: string;
  managerNotes?: string; // 6. Dernier commentaire ou résumé
  comments?: DriverComment[]; // 6. Historique immuable des commentaires archivés (datés et horodatés)
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
}

export interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: string;
  addressLabel?: string;
  wilaya?: string;
}

export type RefuelType = 'partiel_appoint' | 'plein_complet' | 'dotation_mission';

export interface PrepaidFuelCard {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  cardNumber: string; // e.g. "NAFTAL-CORP-0145"
  cardName: string; // e.g. "Carte Naftal Entreprise - Station Chéraga"
  stationName: string; // Station d'essence dépositaire
  stationCity: string; // Ville / Wilaya
  initialBalanceDZD: number; // Dotation initiale approvisionnée
  currentBalanceDZD: number; // Solde restant
  depositDate: string; // Date de mise à disposition à la station
  status: 'active' | 'low_balance' | 'depleted';
  notes?: string;
}

export interface FuelVoucher {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  voucherNumber: string; // e.g. "BR-2026-0089"
  date: string; // YYYY-MM-DD (date d'émission)
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  driverId: string;
  driverName: string;
  driverPhone?: string;
  stationName: string;
  stationCity: string;
  fuelType: 'diesel' | 'essence' | 'gpl';
  refuelType: RefuelType; // "Dotation Partielle / Appoint" ou "Plein Complet" ou "Mission"
  quantityRequestedLiters: number; // Quantité allouée en litres
  estimatedAmountDZD: number; // Montant prévisionnel en DA
  prepaidCardId?: string; // Carte prépayée déposée en station
  prepaidCardNumber?: string;
  issuedBy: string; // Nom du gestionnaire (ex: Karim Ziani)
  issuedAt: string; // Date et heure de délivrance
  notes?: string;
  status: 'emis' | 'ravitaille' | 'annule';

  // Données du reçu après ravitaillement à la station
  stationReceiptNumber?: string; // N° reçu délivré par la station
  actualDate?: string; // Date & heure réelles
  actualQuantityLiters?: number; // Litres réels servis
  actualAmountDZD?: number; // Montant réel débité
  odometerKm?: number; // Kilométrage au compteur lors du ravitaillement
  previousOdometerKm?: number; // Kilométrage précédent
  distanceDrivenKm?: number; // Kilométrage parcouru (delta km)
  calculatedConsumption?: number; // Consommation calculée L/100km
  receiptPhotoUrl?: string; // Scan du reçu station
  completedAt?: string;
}

export interface FuelLog {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  vehicleId: string;
  vehiclePlate: string;
  driverId: string;
  driverName: string;
  amountDZD: number;
  liters: number;
  pricePerLiterDZD: number;
  date: string;
  odometerKm?: number;
  previousOdometerKm?: number;
  distanceDrivenKm?: number;
  stationName: string;
  city: string;
  receiptPhotoUrl?: string;
  status: 'verified' | 'pending' | 'flagged';
  source: 'pwa_scan' | 'pwa_manual' | 'manual' | 'voucher_receipt';
  notes?: string;
  gpsCoordinates?: GPSLocation;
  isOverconsumption?: boolean;
  calculatedConsumption?: number; // L/100km
  refuelType?: RefuelType;
  voucherNumber?: string;
  stationReceiptNumber?: string;
  prepaidCardNumber?: string;
}

export interface MaintenanceRecord {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  vehicleId: string;
  vehiclePlate: string;
  type: 'vidange' | 'plaquettes_freins' | 'pneus' | 'courroie_distribution' | 'revision_generale' | 'reparation_mecanique';
  costDZD: number;
  odometerKm: number;
  date: string;
  garageName: string;
  notes: string;
  invoiceUrl?: string;
  status: 'completed' | 'scheduled';
}

export interface AccidentClaim {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  claimNumber: string; // e.g. "SIN-2026-0042"
  vehicleId: string;
  vehiclePlate: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  date: string;
  time: string;
  location: string; // e.g. "Rond-point Kouba, Alger"
  description: string;
  severity: 'minor' | 'moderate' | 'severe';
  photos: string[];
  thirdPartyInfo?: {
    involved: boolean;
    name?: string;
    phone?: string;
    insuranceCompany?: string;
    plateNumber?: string;
  };
  policeReportFiled: boolean;
  status: 'open' | 'expert_review' | 'insurance_processing' | 'settled';
  insuranceTransmitted?: boolean;
  insuranceTransmittedTo?: InsuranceCompany;
  estimatedCostDZD?: number;
  aiDamageAssessment?: string;
  gpsCoordinates?: GPSLocation;
}

export interface FleetAlert {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  vehicleId: string;
  vehiclePlate: string;
  type: 'vidange_overdue' | 'assurance_expiring' | 'controle_technique' | 'accident_pending' | 'surconsommation' | 'visite_medicale';
  severity: 'high' | 'medium' | 'info';
  title: string;
  message: string;
  dueDate?: string;
  date: string;
  actionRequired: string;
  resolved: boolean;
}

export interface MissionOrder {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  orderNumber: string; // e.g. "OM-2026-0412"
  title: string;
  purpose: string; // Objet de la mission
  departureCity: string;
  departureWilaya: string;
  destinationCity: string;
  destinationWilaya: string;
  intermediateStops: string[];
  departureDate: string;
  departureTime: string;
  returnDate: string;
  returnTime: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverLicenseNumber: string;
  driverLicenseCategory: string;
  estimatedDistanceKm: number;
  estimatedFuelBudgetDZD: number;
  tollFeesDZD: number;
  perDiemDZD: number; // Indemnités de mission journalières (DA)
  totalBudgetDZD: number;
  status: 'draft' | 'approved' | 'in_progress' | 'completed' | 'cancelled';
  signedBy: string; // e.g. "Directeur des Moyens Généraux"
  signedAt?: string;
  officialSeal: boolean;
  notes?: string;
  createdAt: string;
}

export interface AssignmentOrder {
  id: string;
  tenantId?: string;
  orderNumber: string; // e.g. "OA-2026-0001"
  assignmentType: 'permanente' | 'temporaire' | 'fonction' | 'service';
  purpose: string; // Motif / Cadre de l'affectation
  startDate: string; // YYYY-MM-DD (Date de remise / prise en charge)
  endDate?: string; // YYYY-MM-DD (Optionnelle si affectation permanente)
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleChassisNumber?: string;
  vehicleFuelType?: 'diesel' | 'essence' | 'gpl';
  odometerStartKm: number; // Kilométrage odomètre à la remise
  odometerReturnKm?: number; // Kilométrage à la restitution
  beneficiaryId?: string; // ID du conducteur si sélectionné dans la liste des chauffeurs
  beneficiaryName: string; // Nom & Prénom de l'affectataire
  beneficiaryRole: string; // Fonction / Poste (ex: Chauffeur, Cadre, Chef de Service)
  beneficiaryDepartment: string; // Direction / Service d'affectation
  beneficiaryPhone: string;
  beneficiaryLicenseNumber?: string;
  beneficiaryLicenseCategory?: string;
  fuelAllowanceMonthlyLiters?: number; // Dotation carburant mensuelle éventuelle
  handoverChecklist: {
    carteGrise: boolean;
    assurance: boolean;
    controleTechnique: boolean;
    vignette: boolean;
    roueSecoursEtCric: boolean;
    extincteurEtTriangle: boolean;
    doubleCles: boolean;
  };
  vehicleConditionNotes?: string; // Observations état des lieux à la remise
  usageConditions?: string; // Conditions d'usage & responsabilités
  status: 'active' | 'returned' | 'cancelled';
  signedBy: string; // ex: "Responsable du Parc Automobile"
  signedAt?: string;
  returnedAt?: string;
  officialSeal: boolean;
  createdAt: string;
}

export interface SovereignActivityLog {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  driverPhone?: string;
  driverName: string;
  vehiclePlate?: string;
  channel: 'pwa_offline' | 'pwa_online' | 'internal_system';
  type: 'fuel' | 'accident' | 'odometer' | 'mission' | 'location';
  title: string;
  details: string;
  timestamp: string;
  gpsCoordinates?: GPSLocation;
  status: 'synced' | 'validated' | 'alert';
}

export interface SovereignGatewayStatus {
  mode: 'sovereign_on_premise' | 'datacenter_alger';
  dataLocalization: string;
  anpdpCompliance: boolean;
  tlsVersion: string;
  encryption: string;
  activeTerminalsCount: number;
  offlineSyncQueueSize: number;
}

export interface ANPDPComplianceReport {
  framework: string;
  lawNumber: string;
  authority: string;
  dataLocalization: string;
  encryptionStandard: string;
  anpdpRegistrationNumber: string;
  dpoContact: string;
  lastAuditDate: string;
  pwaSandboxed: boolean;
  gpsRetentionDays: number;
}

// ==============================================================================
// MODULE GESTION DES INTERVENTIONS & DOCUMENTS NUMÉRIQUES (DI & FR)
// ==============================================================================
export type InterventionUrgency = 'normal' | 'urgent' | 'critique';

export type InterventionType = 
  | 'vidange_moteur'           // Vidange moteur et remplacement filtres Naftal
  | 'freinage'                 // Plaquettes, disques et liquide de freins
  | 'pneumatiques'             // Remplacement / permutation train de pneus
  | 'distribution'             // Kit courroie de distribution & pompe à eau
  | 'suspension_direction'     // Amortisseurs, rotules, parallélisme
  | 'electricite_batterie'     // Batterie, alternateur, démarreur
  | 'climatisation'            // Circuit climatisation / compresseur
  | 'carrosserie_tolerie'      // Tôlerie, redressage, peinture suite à choc
  | 'revision_generale'        // Révision générale périodique constructeur
  | 'controle_technique_repa'; // Réparations suite à contrôle technique

export type InterventionStatus = 
  | 'demande_emise'       // 1. Demande d'intervention (DI) émise par le Gestionnaire de Flotte
  | 'en_cours_atelier'    // 2. Pris en charge en atelier par le Responsable de Maintenance
  | 'cloturee_receptionnee' // 3. Travaux terminés, Fiche de Réception (FR) validée et signée
  | 'annulee';            // 4. Annulée

export type InterventionNature = 'preventive' | 'curative';

export interface InterventionQualityChecks {
  brakingTested: boolean;      // Essai système de freinage satisfaisant
  fluidLevelsChecked: boolean; // Niveaux liquides moteur et refroidissement conformes
  tiresInspected: boolean;     // Pression et serrage pneumatiques contrôlés
  dashboardWarningsOff: boolean; // Absence de voyants d'alerte allumés au tableau de bord
  roadTested: boolean;         // Essai dynamique sur route concluant
}

export interface VehicleIntervention {
  id: string;
  tenantId?: string; // ID du compte entreprise (Tenant)
  // Numérotation officielle
  interventionOrderNumber: string; // Numéro de Demande d'Intervention : e.g. "DI-2026-0082"
  receptionSheetNumber?: string;   // Numéro de Fiche de Réception : e.g. "FR-2026-0082"
  
  // Typologie d'intervention (Préventive vs Curative)
  natureIntervention?: InterventionNature;
  
  // Véhicule concerné
  vehicleId: string;
  vehiclePlate: string; // e.g. "04512-118-16"
  vehicleMakeModel: string; // e.g. "Renault Symbol 1.6 Expression"
  vehicleCategory?: VehicleCategory; // VP, VU, PL, SM, Bus
  fuelType?: 'diesel' | 'essence' | 'gpl'; // Motorisation
  odometerOutKm: number; // Kilométrage odomètre à la sortie intervention
  odometerInKm?: number; // Kilométrage odomètre au retour intervention
  
  // Chauffeur associé
  driverId?: string;
  driverName?: string;
  driverPhone?: string;

  // Volet 1 : Demande d'Intervention (Générée par le Gestionnaire de Parc)
  type: InterventionType;
  title: string;
  description: string;
  urgency: InterventionUrgency;
  garageType: 'atelier_interne' | 'concessionnaire' | 'partenaire_conventionne';
  garageName: string; // e.g. "Atelier Central Mécanique (Alger)" ou "Concessionnaire Renault Oued Smar"
  dateSortieIntervention: string; // Date et heure de sortie atelier (YYYY-MM-DDTHH:mm)
  estimatedDurationDays?: number;
  requestedBy: string; // e.g. "Karim Ziani (Gestionnaire de Flotte)"
  requestedByRole: 'fleet_manager' | 'super_admin';
  requestDate: string; // YYYY-MM-DD
  officialSealDI: boolean;

  // Volet 2 : Fiche de Réception après Intervention (Générée par le Responsable de Maintenance)
  dateRetourIntervention?: string; // Date et heure de retour au parc (YYYY-MM-DDTHH:mm)
  coutInterventionDZD?: number; // Coût réel de l'intervention en Dinars Algériens (DA)
  workDoneDetails?: string; // Description détaillée des pièces et opérations effectuées
  partsReplaced?: string[]; // Liste des pièces neuves installées
  qualityChecks?: InterventionQualityChecks;
  receptionDecision?: 'conforme_bon_service' | 'avec_reserves';
  receptionNotes?: string;
  receivedBy?: string; // e.g. "Mourad Hadj (Responsable Maintenance)"
  receivedByRole?: 'maintenance_lead' | 'super_admin';
  receptionDate?: string; // YYYY-MM-DD
  officialSealFR?: boolean;

  // Statut global et métadonnées
  status: InterventionStatus;
  notes?: string;
  createdAt: string;
}
