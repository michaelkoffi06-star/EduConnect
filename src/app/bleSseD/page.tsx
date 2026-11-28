'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { getImageDimensionsFromFile } from '@/lib/image-utils';
import LibraryManager from '@/components/admin/LibraryManager';
import MarketManager from '@/components/admin/MarketManager';
import EnglishSubscriptionsManager from '@/components/admin/EnglishSubscriptionsManager';
import ForumModeration from '@/components/admin/ForumModeration';
import SiteUsersManager from '@/components/admin/SiteUsersManager';
import DocumentAccessLog from '@/components/admin/DocumentAccessLog';
import { mailtoHref } from '@/lib/mailto';

interface Subject { id: string; name: string; }

interface InstructorSubject { subject: Subject; }
interface Instructor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  whatsapp: string;
  type: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED';
  levels: string;
  photoUrl?: string | null;
  cniUrl?: string | null;
  cvUrl?: string | null;
  subjects: InstructorSubject[];
}

interface MatchRequest {
  id: string;
  studentEmail: string;
  studentMessage: string;
  instructorId: string;
  instructorName: string;
  status: 'NEW' | 'CONTACTED' | 'DONE';
  createdAt: string;
}

interface Feedback {
  id: string;
  message: string;
  email: string | null;
  status: 'NEW' | 'READ' | 'ARCHIVED';
  createdAt: string;
}

interface WaitlistEntry {
  id: string;
  email: string;
  createdAt: string;
  subject: { id: string; name: string; slug: string } | null;
}

type FilterOption = 'ALL' | 'PENDING' | 'APPROVED' | 'SUSPENDED';
type AdminTab = 'instructors' | 'requests' | 'feedback' | 'waitlist' | 'resources' | 'market' | 'english' | 'forum' | 'siteUsers' | 'accounts';

interface AdminAccount {
  id: string;
  username: string;
  role: 'SUPER_ADMIN' | 'PEDAGOGIE' | 'ADMINISTRATIF';
  createdAt: string;
}

const REQUEST_STATUS_STYLES: Record<string, string> = {
  NEW:       'bg-amber-900/40 text-amber-300 border-amber-500/40',
  CONTACTED: 'bg-sky-900/40 text-sky-300 border-sky-500/40',
  DONE:      'bg-emerald-900/40 text-emerald-300 border-emerald-500/40',
};

const REQUEST_STATUS_LABELS: Record<string, string> = {
  NEW:       'Nouvelle',
  CONTACTED: 'Contacté',
  DONE:      'Terminé',
};

const FEEDBACK_STATUS_STYLES: Record<string, string> = {
  NEW:      'bg-amber-900/40 text-amber-300 border-amber-500/40',
  READ:     'bg-sky-900/40 text-sky-300 border-sky-500/40',
  ARCHIVED: 'bg-gray-700/40 text-gray-400 border-gray-500/40',
};

const FEEDBACK_STATUS_LABELS: Record<string, string> = {
  NEW:      'Nouvelle',
  READ:     'Lue',
  ARCHIVED: 'Archivée',
};

const STATUS_STYLES: Record<string, string> = {
  PENDING:   'bg-amber-900/40 text-amber-300 border-amber-500/40',
  APPROVED:  'bg-emerald-900/40 text-emerald-300 border-emerald-500/40',
  SUSPENDED: 'bg-red-900/40 text-red-300 border-red-500/40',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING:   'En attente',
  APPROVED:  'Approuvé',
  SUSPENDED: 'Suspendu',
};

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('instructors');

  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [filter, setFilter] = useState<FilterOption>('PENDING');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [requests, setRequests] = useState<MatchRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);

  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState<string | null>(null);

  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);
  const [waitlistLoading, setWaitlistLoading] = useState(true);

  const [resourceCount, setResourceCount] = useState(0);


  const [showAccountPanel, setShowAccountPanel] = useState(false);
  const [accCurrentPassword, setAccCurrentPassword] = useState('');
  const [accNewUsername, setAccNewUsername] = useState('');
  const [accNewPassword, setAccNewPassword] = useState('');
  const [accSubmitting, setAccSubmitting] = useState(false);
  const [accMessage, setAccMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [adminUsers, setAdminUsers] = useState<AdminAccount[]>([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState(true);
  const [newAccUsername, setNewAccUsername] = useState('');
  const [newAccPassword, setNewAccPassword] = useState('');
  const [newAccRole, setNewAccRole] = useState<'SUPER_ADMIN' | 'PEDAGOGIE' | 'ADMINISTRATIF'>('PEDAGOGIE');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [accountFormError, setAccountFormError] = useState('');
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState<'SUPER_ADMIN' | 'PEDAGOGIE' | 'ADMINISTRATIF'>('PEDAGOGIE');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchInstructors = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/bleSseD/instructors');
      if (!res.ok) throw new Error();
      setInstructors(await res.json());
    } catch {
      setErrorMsg("Impossible de charger les instructeurs.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRequests = async () => {
    setRequestsLoading(true);
    try {
      const res = await fetch('/api/bleSseD/match-requests');
      if (!res.ok) throw new Error();
      setRequests(await res.json());
    } catch {
      setErrorMsg("Impossible de charger les demandes.");
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchFeedback = async () => {
    setFeedbackLoading(true);
    try {
      const res = await fetch('/api/bleSseD/feedback');
      if (!res.ok) throw new Error();
      setFeedbackList(await res.json());
    } catch {
      setErrorMsg("Impossible de charger les suggestions.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  const fetchWaitlist = async () => {
    setWaitlistLoading(true);
    try {
      const res = await fetch('/api/bleSseD/waitlist');
      if (!res.ok) throw new Error();
      setWaitlistEntries(await res.json());
    } catch {
      setErrorMsg("Impossible de charger la liste d'attente.");
    } finally {
      setWaitlistLoading(false);
    }
  };

  // Nombre de ressources pour le libellé de l'onglet (le contenu est géré par LibraryManager)
  const fetchResources = async () => {
    try {
      const res = await fetch('/api/bleSseD/resources');
      if (!res.ok) throw new Error();
      setResourceCount((await res.json()).length);
    } catch {
      // silencieux : l'onglet Bibliothèque affiche sa propre erreur
    }
  };

  const fetchAdminUsers = async () => {
    setAdminUsersLoading(true);
    try {
      const res = await fetch('/api/bleSseD/admin-users');
      if (!res.ok) throw new Error();
      setAdminUsers(await res.json());
    } catch {
      setErrorMsg('Impossible de charger les comptes.');
    } finally {
      setAdminUsersLoading(false);
    }
  };

  useEffect(() => { fetchInstructors(); fetchRequests(); fetchFeedback(); fetchWaitlist(); fetchResources(); fetchAdminUsers(); }, []);

  const updateRequestStatus = async (id: string, newStatus: string) => {
    setUpdatingRequestId(id);
    try {
      const res = await fetch(`/api/bleSseD/match-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch {
      setErrorMsg("Impossible de mettre à jour la demande.");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const updateFeedbackStatus = async (id: string, newStatus: string) => {
    setUpdatingFeedbackId(id);
    try {
      const res = await fetch(`/api/bleSseD/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setFeedbackList((prev) => prev.map((f) => (f.id === id ? updated : f)));
    } catch {
      setErrorMsg("Impossible de mettre à jour la suggestion.");
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  const newRequestsCount = requests.filter((r) => r.status === 'NEW').length;
  const newFeedbackCount = feedbackList.filter((f) => f.status === 'NEW').length;

  const handleAccountUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccMessage(null);
    setAccSubmitting(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: accCurrentPassword,
          newUsername: accNewUsername.trim() || undefined,
          newPassword: accNewPassword || undefined,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Erreur lors de la mise à jour.');
      setAccMessage({ type: 'success', text: 'Compte mis à jour avec succès.' });
      setAccCurrentPassword('');
      setAccNewUsername('');
      setAccNewPassword('');
    } catch (err: any) {
      setAccMessage({ type: 'error', text: err.message || 'Une erreur est survenue.' });
    } finally {
      setAccSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountFormError('');
    if (!newAccUsername.trim() || !newAccPassword) {
      setAccountFormError('Identifiant et mot de passe sont obligatoires.');
      return;
    }
    setCreatingAccount(true);
    try {
      const res = await fetch('/api/bleSseD/admin-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: newAccUsername.trim(), password: newAccPassword, role: newAccRole }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Erreur lors de la création.');
      setAdminUsers((prev) => [...prev, result]);
      setNewAccUsername('');
      setNewAccPassword('');
      setNewAccRole('PEDAGOGIE');
    } catch (err: any) {
      setAccountFormError(err.message || 'Une erreur est survenue.');
    } finally {
      setCreatingAccount(false);
    }
  };

  const startEditAccount = (acc: AdminAccount) => {
    setEditingAccountId(acc.id);
    setEditUsername(acc.username);
    setEditPassword('');
    setEditRole(acc.role);
  };

  const handleSaveAccountEdit = async (id: string) => {
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/bleSseD/admin-users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: editUsername.trim() || undefined,
          password: editPassword || undefined,
          role: editRole,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Erreur lors de la mise à jour.');
      setAdminUsers((prev) => prev.map((a) => (a.id === id ? result : a)));
      setEditingAccountId(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Impossible de mettre à jour ce compte.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    setDeletingAccountId(id);
    try {
      const res = await fetch(`/api/bleSseD/admin-users/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setAdminUsers((prev) => prev.filter((a) => a.id !== id));
    } catch {
      setErrorMsg('Impossible de supprimer ce compte.');
    } finally {
      setDeletingAccountId(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/bleSseD/logout', { method: 'POST' });
    router.push('/bleSseD/login');
    router.refresh();
  };


  const uploadInstructorFile = async (instructorId: string, kind: 'photo' | 'cni' | 'cv', file: File) => {
    const uploadKey = `${instructorId}:${kind}`;
    setUploadingFile(uploadKey);
    try {
      if (kind === 'photo') {
        const dimensions = await getImageDimensionsFromFile(file);
        if (!dimensions || dimensions.width < 800 || dimensions.height < 800) {
          setErrorMsg(`Photo trop petite${dimensions ? ` (${dimensions.width}x${dimensions.height}px)` : ''}, minimum 800x800px.`);
          return;
        }
      }

      const presignRes = await fetch(`/api/bleSseD/instructors/${instructorId}/files/presign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, contentType: file.type, size: file.size }),
      });
      const presignData = await presignRes.json();
      if (!presignRes.ok) {
        setErrorMsg(presignData.error || 'Échec de la présignature.');
        return;
      }

      const putRes = await fetch(presignData.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!putRes.ok) {
        setErrorMsg("Échec de l'envoi du fichier vers le stockage.");
        return;
      }

      const finalizeRes = await fetch(`/api/bleSseD/instructors/${instructorId}/files`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [`${kind}Type`]: file.type }),
      });
      const result = await finalizeRes.json();
      if (!finalizeRes.ok) {
        setErrorMsg(result.error || "Echec de l'upload.");
        return;
      }
      setInstructors((prev) => prev.map((i) => (i.id === instructorId ? { ...i, ...result } : i)));
    } catch {
      setErrorMsg("Impossible de contacter le serveur pour l'upload.");
    } finally {
      setUploadingFile(null);
    }
  };

  // Remplace le lien personnel /modifier-profil d'un instructeur (s'il a pu fuiter) ;
  // le nouveau lien part par email à l'instructeur, l'équipe ne le voit jamais.
  const regenerateEditLink = async (id: string, name: string) => {
    if (!window.confirm(`Remplacer le lien de modification de ${name} ? L'ancien lien cessera de fonctionner et le nouveau lui sera envoyé par email.`)) return;
    setUpdatingId(id);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await fetch(`/api/bleSseD/instructors/${id}/edit-link`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      if (data.emailSent === false) {
        setErrorMsg(`Le lien de ${name} a été remplacé, mais l'email n'est pas parti. Clique de nouveau sur « Nouveau lien » pour lui en envoyer un.`);
      } else {
        setInfoMsg(`Nouveau lien de modification envoyé par email à ${name}.`);
      }
    } catch (err) {
      setErrorMsg((err instanceof Error && err.message) || 'Impossible de remplacer le lien.');
    } finally {
      setUpdatingId(null);
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/bleSseD/instructors/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setInstructors((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } catch {
      setErrorMsg("Impossible de mettre à jour le statut.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = filter === 'ALL' ? instructors : instructors.filter((i) => i.status === filter);
  const count = (s: FilterOption) => s === 'ALL' ? instructors.length : instructors.filter((i) => i.status === s).length;

  const filters: { value: FilterOption; label: string }[] = [
    { value: 'PENDING',   label: 'En attente' },
    { value: 'APPROVED',  label: 'Approuvés' },
    { value: 'SUSPENDED', label: 'Suspendus' },
    { value: 'ALL',       label: 'Tous' },
  ];

  return (
    <div className="min-h-screen bg-[#0a1628] text-white">

      <SiteHeader active="admin" theme="dark" />

      <div className="bg-[#0d1f38] border-b border-[#2a4a6e] px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs bg-[#c9951a]/20 text-[#c9951a] border border-[#c9951a]/40 px-2 py-0.5 rounded-full font-semibold">Admin</span>
            <p className="text-gray-400 text-sm">Validation et gestion des instructeurs inscrits.</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-[#c9951a]">{count('PENDING')}</span>
            <span className="text-xs text-gray-400 ml-1.5">en attente</span>
            {newRequestsCount > 0 && (
              <>
                <span className="text-gray-600 mx-2">·</span>
                <span className="text-lg font-bold text-sky-400">{newRequestsCount}</span>
                <span className="text-xs text-gray-400 ml-1.5">nouvelle{newRequestsCount > 1 ? 's' : ''} demande{newRequestsCount > 1 ? 's' : ''}</span>
              </>
            )}
            <button
              onClick={() => setShowAccountPanel((v) => !v)}
              className="ml-4 px-3 py-1.5 text-xs font-semibold border border-[#2a4a6e] hover:border-[#c9951a]/50 hover:text-[#c9951a] text-gray-400 rounded-lg transition"
            >
              Mon compte
            </button>
            <button
              onClick={handleLogout}
              className="ml-2 px-3 py-1.5 text-xs font-semibold border border-[#2a4a6e] hover:border-red-500/50 hover:text-red-300 text-gray-400 rounded-lg transition"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {showAccountPanel && (
        <div className="max-w-6xl mx-auto px-6 pt-6">
          <div className="bg-[#112240] border border-[#2a4a6e] rounded-2xl p-5 max-w-md">
            <h3 className="text-sm font-semibold text-white mb-4">Modifier mon compte</h3>
            <form onSubmit={handleAccountUpdate} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Mot de passe actuel *</label>
                <input
                  type="password"
                  value={accCurrentPassword}
                  onChange={(e) => setAccCurrentPassword(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Nouvel identifiant (optionnel)</label>
                <input
                  value={accNewUsername}
                  onChange={(e) => setAccNewUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Nouveau mot de passe (optionnel, 12 caractères min.)</label>
                <input
                  type="password"
                  value={accNewPassword}
                  onChange={(e) => setAccNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                />
              </div>
              {accMessage && (
                <div
                  className={`p-2.5 rounded-lg text-xs border ${
                    accMessage.type === 'success'
                      ? 'bg-emerald-900/30 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-900/30 border-red-500/40 text-red-300'
                  }`}
                >
                  {accMessage.text}
                </div>
              )}
              <button
                type="submit"
                disabled={accSubmitting}
                className="px-4 py-2 bg-[#c9951a] hover:bg-[#d4a820] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition"
              >
                {accSubmitting ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-6 py-8">

        <div className="flex flex-wrap gap-x-2 mb-6 border-b border-[#2a4a6e]">
          <button
            onClick={() => setTab('instructors')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'instructors' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Instructeurs
          </button>
          <button
            onClick={() => setTab('requests')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'requests' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Demandes {newRequestsCount > 0 && `(${newRequestsCount})`}
          </button>
          <button
            onClick={() => setTab('feedback')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'feedback' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Suggestions {newFeedbackCount > 0 && `(${newFeedbackCount})`}
          </button>
          <button
            onClick={() => setTab('waitlist')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'waitlist' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Liste d&apos;attente {waitlistEntries.length > 0 && `(${waitlistEntries.length})`}
          </button>
          <button
            onClick={() => setTab('resources')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'resources' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Bibliothèque {resourceCount > 0 && `(${resourceCount})`}
          </button>
          <button
            onClick={() => setTab('market')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'market' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Marché
          </button>
          <button
            onClick={() => setTab('english')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'english' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Anglais technique
          </button>
          <button
            onClick={() => setTab('forum')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'forum' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Forum
          </button>
          <button
            onClick={() => setTab('siteUsers')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'siteUsers' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Utilisateurs du site
          </button>
          <button
            onClick={() => setTab('accounts')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === 'accounts' ? 'border-[#c9951a] text-[#c9951a]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Comptes de l&apos;équipe
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/40 rounded-lg text-sm text-red-300">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="mb-4 p-3 bg-emerald-900/30 border border-emerald-500/40 rounded-lg text-sm text-emerald-300">
            {infoMsg}
          </div>
        )}

        {tab === 'instructors' && (
          <>

        <div className="flex flex-wrap gap-2 mb-6">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                filter === f.value
                  ? 'bg-[#c9951a] text-[#0a1628] border-[#c9951a]'
                  : 'bg-transparent text-gray-300 border-[#2a4a6e] hover:border-[#c9951a]/60 hover:text-white'
              }`}
            >
              {f.label} ({count(f.value)})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#c9951a] border-t-transparent"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-[#112240] rounded-2xl border border-[#2a4a6e]">
            <p className="text-gray-500">Aucun instructeur dans cette catégorie.</p>
          </div>
        ) : (
          <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-[#2a4a6e]">
                <tr className="text-xs text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-semibold">Nom</th>
                  <th className="text-left px-4 py-3 font-semibold">Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Matières</th>
                  <th className="text-left px-4 py-3 font-semibold">Documents</th>
                  <th className="text-left px-4 py-3 font-semibold">Statut</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e3a5f]">
                {filtered.map((inst) => (
                  <tr key={inst.id} className="hover:bg-[#0d1f38] transition">
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-3">
                        {inst.photoUrl ? (
                          <img
                            src={inst.photoUrl}
                            alt={`${inst.firstName} ${inst.lastName}`}
                            className="w-9 h-9 rounded-full object-cover border border-[#2a4a6e]"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#c9951a]/20 text-[#c9951a] flex items-center justify-center text-xs font-bold border border-[#c9951a]/30">
                            {inst.firstName[0]}{inst.lastName[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white">{inst.firstName} {inst.lastName}</div>
                          <div className="text-xs text-gray-400 mt-0.5">{inst.type.replace('_', ' ')}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="text-gray-300">{inst.email}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{inst.whatsapp}</div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {inst.subjects.length === 0 ? (
                          <span className="text-xs text-gray-500">—</span>
                        ) : (
                          inst.subjects.map((s) => (
                            <span key={s.subject.id} className="bg-[#c9951a]/10 text-[#c9951a] text-xs px-2 py-0.5 rounded border border-[#c9951a]/30">
                              {s.subject.name}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col gap-2 text-xs w-40">

                        <div className="flex items-center gap-2">
                          {inst.photoUrl ? (<a href={inst.photoUrl} target="_blank" rel="noopener noreferrer" className="text-[#c9951a] hover:underline">Photo</a>) : (<span className="text-gray-500">Photo manquante</span>)}
                          <label className="text-gray-400 hover:text-white cursor-pointer">
                            {uploadingFile === `${inst.id}:photo` ? '...' : '(changer)'}
                            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadInstructorFile(inst.id, 'photo', f); e.target.value = ''; }} />
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          {inst.cniUrl ? (<a href={`/api/bleSseD/instructors/${inst.id}/document?type=cni`} target="_blank" rel="noopener noreferrer" className="text-[#c9951a] hover:underline">Voir la CNI</a>) : (<span className="text-gray-500">CNI manquante</span>)}
                          <label className="text-gray-400 hover:text-white cursor-pointer">
                            {uploadingFile === `${inst.id}:cni` ? '...' : '(changer)'}
                            <input type="file" accept="image/jpeg,image/png,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadInstructorFile(inst.id, 'cni', f); e.target.value = ''; }} />
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          {inst.cvUrl ? (<a href={`/api/bleSseD/instructors/${inst.id}/document?type=cv`} target="_blank" rel="noopener noreferrer" className="text-[#c9951a] hover:underline">Voir le CV</a>) : (<span className="text-gray-500">CV manquant</span>)}
                          <label className="text-gray-400 hover:text-white cursor-pointer">
                            {uploadingFile === `${inst.id}:cv` ? '...' : '(changer)'}
                            <input type="file" accept="image/jpeg,image/png,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadInstructorFile(inst.id, 'cv', f); e.target.value = ''; }} />
                          </label>
                        </div>

                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLES[inst.status]}`}>
                        {STATUS_LABELS[inst.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex justify-end gap-2 flex-wrap">
                        {inst.status !== 'APPROVED' && (
                          <button
                            disabled={updatingId === inst.id}
                            onClick={() => updateStatus(inst.id, 'APPROVED')}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#c9951a] hover:bg-[#d4a820] disabled:opacity-50 text-[#0a1628] rounded-lg transition"
                          >
                            Approuver
                          </button>
                        )}
                        {inst.status !== 'SUSPENDED' && (
                          <button
                            disabled={updatingId === inst.id}
                            onClick={() => updateStatus(inst.id, 'SUSPENDED')}
                            className="px-3 py-1.5 text-xs font-semibold bg-transparent border border-red-500/50 hover:bg-red-900/30 disabled:opacity-50 text-red-300 rounded-lg transition"
                          >
                            Suspendre
                          </button>
                        )}
                        {inst.status !== 'PENDING' && (
                          <button
                            disabled={updatingId === inst.id}
                            onClick={() => updateStatus(inst.id, 'PENDING')}
                            className="px-3 py-1.5 text-xs font-semibold bg-transparent border border-[#2a4a6e] hover:bg-[#0d1f38] disabled:opacity-50 text-gray-300 rounded-lg transition"
                          >
                            Remettre en attente
                          </button>
                        )}
                        <button
                          disabled={updatingId === inst.id}
                          onClick={() => regenerateEditLink(inst.id, `${inst.firstName} ${inst.lastName}`)}
                          title="Remplace le lien personnel /modifier-profil de l'instructeur et lui envoie le nouveau par email"
                          className="px-3 py-1.5 text-xs font-semibold bg-transparent border border-[#2a4a6e] hover:bg-[#0d1f38] disabled:opacity-50 text-gray-300 rounded-lg transition"
                        >
                          Nouveau lien
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

          </>
        )}

        {tab === 'requests' && (
          requestsLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#c9951a] border-t-transparent"></div>
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-16 bg-[#112240] rounded-2xl border border-[#2a4a6e]">
              <p className="text-gray-500">Aucune demande de mise en relation pour le moment.</p>
            </div>
          ) : (
            <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-[#2a4a6e]">
                  <tr className="text-xs text-gray-400 uppercase tracking-wide">
                    <th className="text-left px-4 py-3 font-semibold">Demandeur</th>
                    <th className="text-left px-4 py-3 font-semibold">Instructeur souhaité</th>
                    <th className="text-left px-4 py-3 font-semibold">Message</th>
                    <th className="text-left px-4 py-3 font-semibold">Reçue le</th>
                    <th className="text-left px-4 py-3 font-semibold">Statut</th>
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e3a5f]">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-[#0d1f38] transition align-top">
                      <td className="px-4 py-3">
                        <a href={mailtoHref(req.studentEmail)} className="text-[#c9951a] hover:underline">
                          {req.studentEmail}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-white font-medium">{req.instructorName}</td>
                      <td className="px-4 py-3 text-gray-300 max-w-xs">
                        <p className="line-clamp-3">{req.studentMessage}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(req.createdAt).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${REQUEST_STATUS_STYLES[req.status]}`}>
                          {REQUEST_STATUS_LABELS[req.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2 flex-wrap">
                          {req.status !== 'CONTACTED' && (
                            <button
                              disabled={updatingRequestId === req.id}
                              onClick={() => updateRequestStatus(req.id, 'CONTACTED')}
                              className="px-3 py-1.5 text-xs font-semibold bg-sky-600/80 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg transition"
                            >
                              Marquer contacté
                            </button>
                          )}
                          {req.status !== 'DONE' && (
                            <button
                              disabled={updatingRequestId === req.id}
                              onClick={() => updateRequestStatus(req.id, 'DONE')}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#c9951a] hover:bg-[#d4a820] disabled:opacity-50 text-[#0a1628] rounded-lg transition"
                            >
                              Marquer terminé
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {tab === 'feedback' && (
          feedbackLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#c9951a] border-t-transparent"></div>
            </div>
          ) : feedbackList.length === 0 ? (
            <div className="text-center py-16 bg-[#112240] rounded-2xl border border-[#2a4a6e]">
              <p className="text-gray-500">Aucune suggestion pour le moment.</p>
            </div>
          ) : (
            <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-[#2a4a6e]">
                  <tr className="text-xs text-gray-400 uppercase tracking-wide">
                    <th className="text-left px-4 py-3 font-semibold">Message</th>
                    <th className="text-left px-4 py-3 font-semibold">Contact</th>
                    <th className="text-left px-4 py-3 font-semibold">Reçue le</th>
                    <th className="text-left px-4 py-3 font-semibold">Statut</th>
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e3a5f]">
                  {feedbackList.map((fb) => (
                    <tr key={fb.id} className="hover:bg-[#0d1f38] transition align-top">
                      <td className="px-4 py-3 text-gray-300 max-w-md">
                        <p className="whitespace-pre-wrap">{fb.message}</p>
                      </td>
                      <td className="px-4 py-3">
                        {fb.email ? (
                          <a href={mailtoHref(fb.email)} className="text-[#c9951a] hover:underline">{fb.email}</a>
                        ) : (
                          <span className="text-gray-500 text-xs">Anonyme</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(fb.createdAt).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${FEEDBACK_STATUS_STYLES[fb.status]}`}>
                          {FEEDBACK_STATUS_LABELS[fb.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2 flex-wrap">
                          {fb.status !== 'READ' && (
                            <button
                              disabled={updatingFeedbackId === fb.id}
                              onClick={() => updateFeedbackStatus(fb.id, 'READ')}
                              className="px-3 py-1.5 text-xs font-semibold bg-sky-600/80 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg transition"
                            >
                              Marquer lue
                            </button>
                          )}
                          {fb.status !== 'ARCHIVED' && (
                            <button
                              disabled={updatingFeedbackId === fb.id}
                              onClick={() => updateFeedbackStatus(fb.id, 'ARCHIVED')}
                              className="px-3 py-1.5 text-xs font-semibold bg-transparent border border-[#2a4a6e] hover:bg-[#0d1f38] disabled:opacity-50 text-gray-300 rounded-lg transition"
                            >
                              Archiver
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {tab === 'waitlist' && (
          waitlistLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#c9951a] border-t-transparent"></div>
            </div>
          ) : waitlistEntries.length === 0 ? (
            <div className="text-center py-16 bg-[#112240] rounded-2xl border border-[#2a4a6e]">
              <p className="text-gray-500">Aucune inscription en liste d&apos;attente pour le moment.</p>
            </div>
          ) : (
            <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-[#2a4a6e]">
                  <tr className="text-xs text-gray-400 uppercase tracking-wide">
                    <th className="text-left px-4 py-3 font-semibold">Matière recherchée</th>
                    <th className="text-left px-4 py-3 font-semibold">Contact</th>
                    <th className="text-left px-4 py-3 font-semibold">Inscrit le</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e3a5f]">
                  {waitlistEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#0d1f38] transition align-top">
                      <td className="px-4 py-3 text-gray-300 font-semibold">
                        {entry.subject ? entry.subject.name : <span className="text-gray-500 italic">Matière supprimée</span>}
                      </td>
                      <td className="px-4 py-3">
                        <a href={mailtoHref(entry.email)} className="text-[#c9951a] hover:underline">{entry.email}</a>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString('fr-FR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {tab === 'resources' && <LibraryManager canEdit onCountChange={setResourceCount} />}
        {tab === 'market' && <MarketManager />}
        {tab === 'english' && <EnglishSubscriptionsManager />}
        {tab === 'forum' && <ForumModeration />}
        {tab === 'siteUsers' && <SiteUsersManager />}
        {tab === 'accounts' && (
          <div className="space-y-6">
            <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Créer un compte</h3>
              <form onSubmit={handleCreateAccount} className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Identifiant *</label>
                  <input
                    value={newAccUsername}
                    onChange={(e) => setNewAccUsername(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Mot de passe * (12 car. min.)</label>
                  <input
                    type="password"
                    value={newAccPassword}
                    onChange={(e) => setNewAccPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Rôle</label>
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as typeof newAccRole)}
                    className="w-full px-3 py-2 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-sm text-white focus:outline-none focus:border-[#c9951a]"
                  >
                    <option value="PEDAGOGIE">Pédagogie</option>
                    <option value="ADMINISTRATIF">Administratif</option>
                    <option value="SUPER_ADMIN">Super-admin</option>
                  </select>
                </div>
                {accountFormError && (
                  <div className="col-span-3 p-2.5 bg-red-900/30 border border-red-500/40 rounded-lg text-xs text-red-300">
                    {accountFormError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={creatingAccount}
                  className="col-span-3 px-4 py-2.5 bg-[#c9951a] hover:bg-[#d4a820] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition"
                >
                  {creatingAccount ? 'Création...' : 'Créer le compte'}
                </button>
              </form>
            </div>

            {adminUsersLoading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#c9951a] border-t-transparent"></div>
              </div>
            ) : (
              <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="border-b border-[#2a4a6e]">
                    <tr className="text-xs text-gray-400 uppercase tracking-wide">
                      <th className="text-left px-4 py-3 font-semibold">Identifiant</th>
                      <th className="text-left px-4 py-3 font-semibold">Rôle</th>
                      <th className="text-left px-4 py-3 font-semibold">Créé le</th>
                      <th className="text-right px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e3a5f]">
                    {adminUsers.map((acc) => (
                      <tr key={acc.id} className="hover:bg-[#0d1f38] transition align-top">
                        {editingAccountId === acc.id ? (
                          <>
                            <td className="px-4 py-3">
                              <input
                                value={editUsername}
                                onChange={(e) => setEditUsername(e.target.value)}
                                className="w-full px-2 py-1.5 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-xs text-white focus:outline-none focus:border-[#c9951a]"
                              />
                              <input
                                type="password"
                                placeholder="Nouveau mot de passe (optionnel)"
                                value={editPassword}
                                onChange={(e) => setEditPassword(e.target.value)}
                                className="w-full mt-1.5 px-2 py-1.5 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-xs text-white focus:outline-none focus:border-[#c9951a]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={editRole}
                                onChange={(e) => setEditRole(e.target.value as typeof editRole)}
                                className="w-full px-2 py-1.5 bg-[#0d1f38] border border-[#2a4a6e] rounded-lg text-xs text-white focus:outline-none focus:border-[#c9951a]"
                              >
                                <option value="PEDAGOGIE">Pédagogie</option>
                                <option value="ADMINISTRATIF">Administratif</option>
                                <option value="SUPER_ADMIN">Super-admin</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 text-gray-400 text-xs">
                              {new Date(acc.createdAt).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-2">
                                <button
                                  disabled={savingEdit}
                                  onClick={() => handleSaveAccountEdit(acc.id)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg transition"
                                >
                                  Enregistrer
                                </button>
                                <button
                                  onClick={() => setEditingAccountId(null)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-transparent border border-[#2a4a6e] hover:bg-[#0d1f38] text-gray-300 rounded-lg transition"
                                >
                                  Annuler
                                </button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 text-white font-medium">{acc.username}</td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{acc.role}</td>
                            <td className="px-4 py-3 text-gray-400 text-xs">
                              {new Date(acc.createdAt).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => startEditAccount(acc)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#0d1f38] hover:bg-[#1a2f4d] border border-[#2a4a6e] text-white rounded-lg transition"
                                >
                                  Modifier
                                </button>
                                <button
                                  disabled={deletingAccountId === acc.id}
                                  onClick={() => handleDeleteAccount(acc.id)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-red-900/40 hover:bg-red-900/70 disabled:opacity-50 text-red-300 rounded-lg transition"
                                >
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <DocumentAccessLog />
          </div>
        )}
      </main>
    </div>
  );
}
