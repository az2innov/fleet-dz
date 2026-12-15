import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Key,
  KeyRound, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  X,
  RefreshCw, 
  Mail, 
  Send, 
  Users, 
  LogOut, 
  Building2, 
  Check,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Server
} from 'lucide-react';
import { UserRole, UserSession, Tenant } from '../types.js';

interface Auth2FAModalProps {
  currentSession: UserSession;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSession: (newSession: UserSession) => void;
  onLogout?: () => void;
  isLockScreen?: boolean;
  currentTenant?: Tenant | null;
  tenantsList?: Tenant[];
  onSwitchTenant?: (tenantId: string) => void;
}

export const ROLES_CONFIG: {
  role: UserRole;
  label: string;
  badgeColor: string;
  description: string;
  permissions: string[];
}[] = [
  {
    role: 'root',
    label: 'Root Plateforme',
    badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
    description: 'Super-administrateur souverain : gestion multi-tenant, sauvegardes/restauration, gestion des accès.',
    permissions: ['Gestion des Tenants', 'Disaster Recovery (Backups)', 'Comptes & Reset Passwords', 'Supervision globale'],
  },
  {
    role: 'super_admin',
    label: 'Super Administrateur',
    badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
    description: 'Accès souverain total au tenant : sécurité A2F par email, conformité ANPDP, audit des accès et configuration.',
    permissions: ['Tous les droits du Tenant', 'Gestion rôles du tenant', 'Audit souverain', 'Parc & Missions'],
  },
  {
    role: 'fleet_manager',
    label: 'Gestionnaire de Parc (RespParc)',
    badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    description: 'Pilotage complet du parc, affectation des chauffeurs, ordres de mission, demandes d intervention (DI) et bons Naftal.',
    permissions: ['CRUD Véhicules', 'CRUD Chauffeurs', 'Ordres de Mission', 'Émission DI Atelier', 'Bons Carburant Naftal'],
  },
  {
    role: 'maintenance_lead',
    label: 'Responsable Maintenance (RespMaintenance)',
    badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
    description: 'Gestion des révisions, établissement des fiches de réception après travaux (FR), contrôle qualité et pièces.',
    permissions: ['Fiches de Réception (FR)', 'Validation Ateliers', 'Suivi Pneumatiques & Vidanges', 'Clôture Interventions'],
  },
  {
    role: 'controller',
    label: 'Contrôleur de Gestion (ControleurGestion)',
    badgeColor: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30',
    description: 'Supervision financière TCO : coût d acquisition + coûts des interventions + dépenses carburant en Dinars (DA).',
    permissions: ['Tableau TCO Global (DA)', 'Rapports Coûts Interventions', 'Audit Carburant', 'Exports Financiers'],
  },
  {
    role: 'driver',
    label: 'Conducteur / Chauffeur',
    badgeColor: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/30',
    description: 'Interface mobile PWA : relevé odomètre, reçus carburant Naftal, déclaration express et mission active.',
    permissions: ['PWA Mode Hors-Ligne', 'Odomètre quotidien', 'Scan Reçus Naftal', 'Déclaration Sinistre'],
  },
];

export const Auth2FAModal: React.FC<Auth2FAModalProps> = ({
  currentSession,
  isOpen,
  onClose,
  onUpdateSession,
  onLogout,
  isLockScreen = false,
  currentTenant,
  tenantsList = [],
  onSwitchTenant,
}) => {
  // Step in the authentication flow: 'credentials' -> '2fa' OR 'setup_password'
  const [step, setStep] = useState<'credentials' | '2fa' | 'setup_password'>('credentials');
  
  // Credentials Form (Code Organisation confidentiel au lieu d'une liste publique - Zero Discovery)
  const [tenantCodeInput, setTenantCodeInput] = useState<string>('');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isMultiRoot, setIsMultiRoot] = useState<boolean>(false);

  // Setup / Reset Password Form (Politique de mots de passe forts)
  const [setupTenantCode, setSetupTenantCode] = useState<string>('');
  const [setupToken, setSetupToken] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [setupSuccessMsg, setSetupSuccessMsg] = useState<string | null>(null);

  // 2FA Step
  const [totpCode, setTotpCode] = useState<string>('');
  const [pendingEmail, setPendingEmail] = useState<string>('');
  const [pendingRole, setPendingRole] = useState<string>('super_admin');
  const [pendingTenantName, setPendingTenantName] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);
  const [emailSuccessMsg, setEmailSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verificationSuccess, setVerificationSuccess] = useState<boolean>(false);
  const [isSendingResetA2F, setIsSendingResetA2F] = useState<boolean>(false);
  const [rootResetCodeSentMsg, setRootResetCodeSentMsg] = useState<string | null>(null);

  // Keep tenant updated
  useEffect(() => {
    if (currentTenant?.tenantCode) {
      setSetupTenantCode(currentTenant.tenantCode);
    }
  }, [currentTenant]);

  // Vérifier si plusieurs comptes Root sont configurés (pour basculer automatiquement sur Email + Mot de passe + A2F en multi-Root)
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/auth/root-config')
      .then(r => r.json())
      .then(data => {
        if (typeof data?.multiRoot === 'boolean') {
          setIsMultiRoot(data.multiRoot);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const isRootSelected = selectedRole === 'root';

  // Calculateur de force du mot de passe (Politique Mots de Passe Forts)
  const getPasswordStrength = (pwd: string) => {
    const hasMinLength = pwd.length >= 8;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasDigit = /[0-9]/.test(pwd);
    const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(pwd);
    const commonWeak = ['12345678', 'password', 'motdepasse', 'admin123', 'azerty123', 'qwerty123', 'algerie2026', 'fleet2026'];
    const isNotCommon = pwd.length > 0 && !commonWeak.includes(pwd.toLowerCase());

    const criteria = [hasMinLength, hasUpper, hasLower, hasDigit, hasSpecial, isNotCommon];
    const passedCount = criteria.filter(Boolean).length;
    const isValid = hasMinLength && hasUpper && hasLower && hasDigit && hasSpecial && isNotCommon;

    let scoreLabel = 'Trop court';
    let barColor = 'bg-slate-300 dark:bg-slate-700';
    let textColor = 'text-slate-400';
    let percent = Math.min(100, Math.round((passedCount / 6) * 100));

    if (pwd.length === 0) {
      percent = 0;
      scoreLabel = 'Saisissez un mot de passe';
    } else if (passedCount <= 2) {
      barColor = 'bg-rose-500';
      textColor = 'text-rose-600 dark:text-rose-400';
      scoreLabel = 'Très faible (Rejeté)';
    } else if (passedCount <= 4) {
      barColor = 'bg-amber-500';
      textColor = 'text-amber-600 dark:text-amber-400';
      scoreLabel = 'Moyen (Critères manquants)';
    } else if (passedCount === 5) {
      barColor = 'bg-lime-500';
      textColor = 'text-lime-600 dark:text-lime-400';
      scoreLabel = 'Bon (Presque conforme)';
    } else if (isValid) {
      barColor = 'bg-emerald-500';
      textColor = 'text-emerald-600 dark:text-emerald-400';
      scoreLabel = 'Fort & Conforme Souverain ANPDP';
    }

    return {
      hasMinLength,
      hasUpper,
      hasLower,
      hasDigit,
      hasSpecial,
      isNotCommon,
      passedCount,
      isValid,
      percent,
      scoreLabel,
      barColor,
      textColor,
    };
  };

  const passwordStrength = getPasswordStrength(newPasswordInput);

  // Sélection de profil utilisateur SANS AUCUN pré-remplissage (champs 100% vierges)
  const handleSelectRole = (role: UserRole) => {
    setErrorMsg(null);
    setSelectedRole(prev => prev === role ? null : role);
    // Strictement aucun préremplissage des champs : Code Organisation, Email et Mot de passe restent vierges
  };

  // Step 1: Submit Credentials (Tenant Code + Email + Password, ou Root global sans Code Organisation)
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSendingEmail(true);

    try {
      const res = await fetch('/api/auth/login-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isRootMode: isRootSelected,
          tenantCode: isRootSelected ? 'ROOT' : tenantCodeInput.trim().toUpperCase(),
          tenant: isRootSelected ? 'ROOT' : tenantCodeInput.trim().toUpperCase(),
          email: (isRootSelected && !isMultiRoot) ? '' : emailInput.trim(),
          password: passwordInput,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de l'authentification");
      }

      // Check if user must first set their private password
      if (data.requirePasswordSetup) {
        setPendingEmail(data.email);
        setPendingTenantName(data.tenantName);
        setSetupTenantCode(isRootSelected ? 'ROOT' : tenantCodeInput.trim().toUpperCase());
        setSetupToken(data.token || '');
        setStep('setup_password');
        setIsSendingEmail(false);
        return;
      }

      // Credentials verified! Proceed to 2FA Step
      setPendingEmail(data.deliveredTo || data.email);
      setPendingRole(data.role);
      setPendingTenantName(data.tenantName);
      if (data.emailDelivered === false) {
        setErrorMsg(`Le serveur a généré le code, mais le relais d'expédition a retourné : ${data.message}`);
        setEmailSuccessMsg(null);
      } else {
        setEmailSuccessMsg(data.message || `Code A2F expédié à ${data.deliveredTo || data.email}`);
      }
      setStep('2fa');
      setTotpCode('');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Demande de code A2F pour réinitialisation du mot de passe Root (Mono ou Multi-Root)
  const handleRequestRootResetCode = async (emailOverride?: string) => {
    setIsSendingResetA2F(true);
    setErrorMsg(null);
    setRootResetCodeSentMsg(null);
    try {
      const targetEmail = (emailOverride ?? pendingEmail ?? emailInput ?? '').trim();
      const res = await fetch('/api/auth/request-root-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: isMultiRoot ? targetEmail : '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la demande du code A2F');
      setRootResetCodeSentMsg(data.message || `Code A2F expédié avec succès à ${data.deliveredTo || 'votre adresse Root'}`);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSendingResetA2F(false);
    }
  };

  // Step 2 (Optional): Set Private Strong Password
  const handleSetupPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!passwordStrength.isValid) {
      setErrorMsg('Le mot de passe doit respecter tous les critères de sécurité de la politique de mots de passe forts.');
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setErrorMsg('Les deux mots de passe saisis ne correspondent pas.');
      return;
    }

    try {
      const isRoot = isRootSelected ||
                     setupTenantCode.trim().toUpperCase() === 'ROOT' ||
                     (pendingEmail && pendingEmail.toLowerCase() === 'dzfleetai@gmail.com') ||
                     (emailInput && emailInput.toLowerCase() === 'dzfleetai@gmail.com');

      const res = await fetch('/api/auth/setup-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isRootMode: isRoot,
          email: isRoot ? (isMultiRoot ? (pendingEmail || emailInput).trim() : '') : (pendingEmail || emailInput).trim(),
          tenantCode: isRoot ? 'ROOT' : setupTenantCode.trim().toUpperCase(),
          tenantId: isRoot ? 'ROOT' : setupTenantCode.trim().toUpperCase(),
          token: setupToken.trim(),
          newPassword: newPasswordInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la configuration du mot de passe');

      setSetupSuccessMsg('Votre mot de passe fort a été configuré avec succès ! Redirection vers la connexion...');
      setPasswordInput(newPasswordInput);
      if (!isRoot) {
        setTenantCodeInput(setupTenantCode.trim().toUpperCase());
      }
      setTimeout(() => {
        setStep('credentials');
        setSetupSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Step 3: Verify 2FA Code
  const handleVerify2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpCode || totpCode.trim().length < 6) {
      setErrorMsg('Veuillez saisir le code de vérification à 6 chiffres.');
      return;
    }

    setIsVerifying(true);
    setErrorMsg(null);

    try {
      const isRoot2FA = pendingRole === 'root' || isRootSelected || tenantCodeInput.trim().toUpperCase() === 'ROOT';
      const res = await fetch('/api/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: pendingEmail || emailInput,
          role: pendingRole,
          code: totpCode.trim(),
          tenantCode: isRoot2FA ? 'ROOT' : tenantCodeInput.trim().toUpperCase(),
          tenantId: isRoot2FA ? 'platform-root' : tenantCodeInput.trim().toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Code A2F invalide ou expiré');

      setVerificationSuccess(true);

      // If switched tenant, also update active tenant in parent
      if (onSwitchTenant && data.session?.tenantId && data.session?.tenantId !== 'platform-root') {
        onSwitchTenant(data.session.tenantId);
      }

      onUpdateSession(data.session);

      setTimeout(() => {
        setVerificationSuccess(false);
        setStep('credentials');
        setTotpCode('');
        onClose();
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  // Resend 2FA Email
  const handleResend2FA = async () => {
    setIsSendingEmail(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/auth/send-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: pendingRole, email: pendingEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.emailDelivered === false) {
          setErrorMsg(`Le relais d'expédition a retourné une erreur : ${data.message}`);
          setEmailSuccessMsg(null);
        } else {
          setEmailSuccessMsg(data.message || `Un nouveau code A2F a été expédié à ${data.deliveredTo || pendingEmail}`);
        }
      } else {
        setErrorMsg(data.error || 'Erreur lors du renvoi du code');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 antialiased">
      <div className="bg-white dark:bg-[#0c121e] rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden relative flex flex-col">
        
        {/* Top Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative">
          {!isLockScreen && (
            <button
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2.5 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Souveraineté Nationale & ANPDP
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Isolation Multi-Tenant
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-white">
            {step === 'credentials' && 'Connexion Sécurisée à Dz-Fleet AI'}
            {step === '2fa' && 'Validation Double Facteur (A2F)'}
            {step === 'setup_password' && 'Définir Votre Mot de Passe Privé'}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {step === 'credentials' && 'Accès partitionné par Organisation, Identifiant et Mot de passe'}
            {step === '2fa' && `Code souverain expédié à ${pendingEmail}`}
            {step === 'setup_password' && 'Ce mot de passe restera strictement confidentiel et connu de vous seul'}
          </p>
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{errorMsg}</div>
          </div>
        )}

        {/* ===================== STEP 1: CREDENTIALS (TENANT CODE + EMAIL + PASSWORD) ===================== */}
        {step === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} className="p-6 space-y-4">
            
            {/* Profils d'accès (Sélection de rôle SANS AUCUN pré-remplissage) */}
            <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSelectRole('super_admin')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    selectedRole === 'super_admin'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm ring-2 ring-rose-500/30'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-500/20 hover:bg-rose-100'
                  }`}
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRole('maintenance_lead')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    selectedRole === 'maintenance_lead'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm ring-2 ring-amber-500/30'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-500/20 hover:bg-amber-100'
                  }`}
                >
                  Resp. Maintenance
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRole('fleet_manager')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    selectedRole === 'fleet_manager'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm ring-2 ring-emerald-500/30'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 hover:bg-emerald-100'
                  }`}
                >
                  Resp. Parc
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRole('controller')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    selectedRole === 'controller'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm ring-2 ring-sky-500/30'
                      : 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-500/20 hover:bg-sky-100'
                  }`}
                >
                  Contrôleur Gestion
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRole('root')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all flex items-center gap-1 ml-auto ${
                    selectedRole === 'root'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm ring-2 ring-purple-500/30'
                      : 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/30 hover:bg-purple-100'
                  }`}
                >
                  👑 Root
                </button>
              </div>
            </div>

            {/* Bandeau d'accès Root global (Multi-Tenants : aucun Code Organisation demandé) */}
            {isRootSelected && (
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-500/25 text-purple-900 dark:text-purple-200 text-xs space-y-0.5">
                <div className="font-bold flex items-center gap-1.5">
                  <span>👑</span>
                  Supervision Plateforme (Tous les Tenants)
                </div>
                <p className="text-[11px] text-purple-700 dark:text-purple-300/90">
                  {isMultiRoot
                    ? 'Saisissez votre email Root et votre mot de passe pour recevoir votre code A2F.'
                    : 'Saisissez votre mot de passe Root pour recevoir votre code de validation A2F.'}
                </p>
              </div>
            )}

            {/* Tenant Code Input (masqué en mode Root car Root supervise l'ensemble des tenants) */}
            {!isRootSelected && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                    Code Organisation (Tenant Code) *
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">Fourni par Root</span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ex: SONATRACH-001"
                  value={tenantCodeInput}
                  onChange={e => setTenantCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold tracking-wider uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
                  Isolation stricte (Zero Discovery) : aucune liste publique d'entreprises n'est divulguée.
                </p>
              </div>
            )}

            {/* Email / Identifiant (affiché pour les tenants, et en mode Root dès que plusieurs comptes Root existent) */}
            {(!isRootSelected || isMultiRoot) && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {isRootSelected ? 'Email Superviseur Root *' : 'Identifiant / Email Personnel *'}
                </label>
                <input
                  type="email"
                  required
                  placeholder={isRootSelected ? 'ex: superviseur@domaine.dz' : 'ex: SuperAdmin@sonatrach.com ou user@gmail.com'}
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            {/* Mot de passe */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  Mot de Passe *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const cleanCode = isRootSelected ? 'ROOT' : tenantCodeInput.trim().toUpperCase();
                    const cleanEmail = (isRootSelected && !isMultiRoot) ? '' : emailInput.trim();
                    setPendingEmail(cleanEmail);
                    setSetupTenantCode(cleanCode);
                    setStep('setup_password');
                    if (isRootSelected || cleanCode === 'ROOT' || cleanEmail.toLowerCase() === 'dzfleetai@gmail.com') {
                      if (!isMultiRoot || cleanEmail) {
                        handleRequestRootResetCode(cleanEmail);
                      }
                    }
                  }}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  {isRootSelected ? 'Modifier le mot de passe Root (A2F)' : 'Première connexion ? Définir mon mot de passe'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  className="w-full px-3 py-2.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSendingEmail}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 transition-all mt-2"
            >
              {isSendingEmail ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Vérification & Envoi du Code A2F...
                </>
              ) : (
                <>
                  Valider les Identifiants & Recevoir le Code A2F
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ===================== STEP 2: SETUP / RESET STRONG PASSWORD ===================== */}
        {step === 'setup_password' && (
          <form onSubmit={handleSetupPasswordSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            {setupSuccessMsg ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs text-center font-semibold space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <div>{setupSuccessMsg}</div>
              </div>
            ) : (
              <>
                {(() => {
                  const isRootSetup = isRootSelected ||
                                      setupTenantCode.trim().toUpperCase() === 'ROOT' ||
                                      (pendingEmail && pendingEmail.toLowerCase() === 'dzfleetai@gmail.com') ||
                                      (emailInput && emailInput.toLowerCase() === 'dzfleetai@gmail.com');

                  return (
                    <>
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          Définition de Votre Mot de Passe Privé Fort
                        </div>
                        <p>
                          {isRootSetup
                            ? "Pour modifier le mot de passe Superviseur Root Plateforme, un code de validation A2F souverain est expédié sur l'adresse email Root associée."
                            : "Ce mot de passe n'est connu que de vous seul. Veuillez renseigner le Code Organisation et le Jeton d'activation communiqués par l'administrateur Root."}
                        </p>
                      </div>

                      {/* Tenant Code (masqué pour Root) */}
                      {!isRootSetup && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Code Organisation (Tenant Code) * :
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: SONATRACH-001"
                            value={setupTenantCode}
                            onChange={e => setSetupTenantCode(e.target.value.toUpperCase())}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold tracking-wider uppercase text-emerald-600 dark:text-emerald-400"
                          />
                        </div>
                      )}

                      {/* Email (affiché pour les tenants, et pour Root en mode multi-Root) */}
                      {(!isRootSetup || isMultiRoot) && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {isRootSetup ? 'Email Superviseur Root * :' : 'Identifiant / Adresse Email * :'}
                          </label>
                          <input
                            type="email"
                            required
                            value={pendingEmail || emailInput}
                            onChange={e => setPendingEmail(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                      )}

                      {/* Token or A2F validation */}
                      {isRootSetup ? (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                              <Key className="w-3.5 h-3.5 text-emerald-500" />
                              Code A2F de Validation * :
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRequestRootResetCode(pendingEmail || emailInput)}
                              disabled={isSendingResetA2F}
                              className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                            >
                              <RefreshCw className={`w-3 h-3 ${isSendingResetA2F ? 'animate-spin' : ''}`} />
                              {isSendingResetA2F ? 'Envoi...' : 'Demander / Renvoyer Code A2F'}
                            </button>
                          </div>
                          <input
                            type="text"
                            maxLength={6}
                            required
                            placeholder="000000"
                            value={setupToken}
                            onChange={e => setSetupToken(e.target.value.replace(/[^0-9]/g, ''))}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold tracking-widest text-center text-emerald-600 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          {rootResetCodeSentMsg && (
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              {rootResetCodeSentMsg}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Jeton d'Activation / Réinitialisation (fourni par Root) * :
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: ACT-7X9K2A ou RST-..."
                            value={setupToken}
                            onChange={e => setSetupToken(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* New Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nouveau Mot de Passe Privé Fort * :
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Ex: Algerie2026!#"
                      value={newPasswordInput}
                      onChange={e => setNewPasswordInput(e.target.value)}
                      className="w-full px-3 py-2 pr-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Strength Meter & Checklist */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300">Niveau de Sécurité :</span>
                    <span className={`font-bold ${passwordStrength.textColor}`}>
                      {passwordStrength.scoreLabel}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${passwordStrength.barColor}`}
                      style={{ width: `${passwordStrength.percent}%` }}
                    />
                  </div>

                  {/* Criteria Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                    <div className={`flex items-center gap-1.5 ${passwordStrength.hasMinLength ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                      {passwordStrength.hasMinLength ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block shrink-0" />}
                      8 caractères minimum
                    </div>

                    <div className={`flex items-center gap-1.5 ${passwordStrength.hasUpper && passwordStrength.hasLower ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                      {passwordStrength.hasUpper && passwordStrength.hasLower ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block shrink-0" />}
                      Majuscule & minuscule
                    </div>

                    <div className={`flex items-center gap-1.5 ${passwordStrength.hasDigit ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                      {passwordStrength.hasDigit ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block shrink-0" />}
                      Au moins 1 chiffre (0-9)
                    </div>

                    <div className={`flex items-center gap-1.5 ${passwordStrength.hasSpecial ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                      {passwordStrength.hasSpecial ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block shrink-0" />}
                      Caractère spécial (!@#$...)
                    </div>

                    <div className={`flex items-center gap-1.5 col-span-full ${passwordStrength.isNotCommon ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'}`}>
                      {passwordStrength.isNotCommon ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-3.5 h-3.5 rounded-full border border-rose-300 inline-block shrink-0" />}
                      Pas de mot de passe simple (azerty, 12345678...)
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Confirmez le Mot de Passe * :
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Retapez le mot de passe fort"
                    value={confirmPasswordInput}
                    onChange={e => setConfirmPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                  />
                  {confirmPasswordInput && confirmPasswordInput !== newPasswordInput && (
                    <p className="text-[10px] text-rose-500 mt-1 font-semibold">
                      Les deux mots de passe ne correspondent pas.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('credentials')}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                  >
                    ← Retour à la connexion
                  </button>

                  <button
                    type="submit"
                    disabled={!passwordStrength.isValid || newPasswordInput !== confirmPasswordInput}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md"
                  >
                    Valider mon Mot de Passe Fort
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {/* ===================== STEP 3: 2FA VERIFICATION ===================== */}
        {step === '2fa' && (
          <form onSubmit={handleVerify2FASubmit} className="p-6 space-y-4">
            
            {emailSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>{emailSuccessMsg}</div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 text-center">
                Saisissez le Code A2F à 6 chiffres :
              </label>

              <div className="flex justify-center">
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  required
                  placeholder="000000"
                  value={totpCode}
                  onChange={e => setTotpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-56 text-center text-3xl font-mono font-black tracking-[10px] py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-emerald-500/50 text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-2">
              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                ← Changer de compte
              </button>

              <button
                type="button"
                onClick={handleResend2FA}
                disabled={isSendingEmail}
                className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${isSendingEmail ? 'animate-spin' : ''}`} />
                Renvoyer le code
              </button>
            </div>

            <button
              type="submit"
              disabled={isVerifying || totpCode.length < 6}
              className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                verificationSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/20'
              }`}
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Vérification du Code...
                </>
              ) : verificationSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Authentifié avec Succès !
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Confirmer et Accéder à la Session
                </>
              )}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
