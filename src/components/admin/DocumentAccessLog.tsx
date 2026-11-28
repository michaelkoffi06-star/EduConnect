'use client';

import { useEffect, useState } from 'react';

// Onglet « Comptes » du panneau /bleSseD : journal des consultations des CNI et CV des
// instructeurs (qui, quoi, quand, depuis quelle IP). Voir §7septvicies de la doc.

interface LogRow {
  id: string;
  adminUsername: string;
  adminRole: string;
  instructorId: string;
  instructorName: string | null;
  documentType: string;
  ip: string;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  PEDAGOGIE: 'Pédagogie',
  ADMINISTRATIF: 'Administratif',
};

export default function DocumentAccessLog() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/bleSseD/document-access-logs')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Chargement impossible.');
        setLogs(data.logs);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#112240] rounded-2xl border border-[#2a4a6e] p-5">
      <h3 className="text-sm font-semibold text-white mb-1">Consultations des CNI et CV</h3>
      <p className="text-xs text-gray-400 mb-4">
        Les 200 dernières ouvertures d&apos;une pièce d&apos;identité ou d&apos;un CV d&apos;instructeur. Une
        consultation inattendue peut signaler un compte de l&apos;équipe utilisé par quelqu&apos;un d&apos;autre.
      </p>
      {loading ? (
        <p className="text-sm text-gray-400">Chargement…</p>
      ) : error ? (
        <p className="text-sm text-red-300">{error}</p>
      ) : logs.length === 0 ? (
        <p className="text-sm text-gray-400">Aucune consultation enregistrée.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-[#2a4a6e]">
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium">Compte</th>
                <th className="py-2 pr-4 font-medium">Document</th>
                <th className="py-2 pr-4 font-medium">Instructeur</th>
                <th className="py-2 font-medium">Adresse IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-[#2a4a6e]/50 text-gray-200">
                  <td className="py-2 pr-4 whitespace-nowrap">{new Date(l.createdAt).toLocaleString('fr-FR')}</td>
                  <td className="py-2 pr-4">
                    {l.adminUsername}{' '}
                    <span className="text-xs text-gray-400">({ROLE_LABELS[l.adminRole] ?? l.adminRole})</span>
                  </td>
                  <td className="py-2 pr-4">{l.documentType === 'cni' ? 'CNI' : 'CV'}</td>
                  <td className="py-2 pr-4">{l.instructorName ?? <span className="text-gray-500">instructeur supprimé</span>}</td>
                  <td className="py-2 font-mono text-xs text-gray-400">{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
