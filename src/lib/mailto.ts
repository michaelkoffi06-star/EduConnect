// Lien mailto: sûr pour une adresse saisie par un visiteur (panneaux admin, §7quatervicies).
// Sans encodage, une « adresse » comme `x@y.ci?bcc=autre@z.com&body=...` ajouterait des
// destinataires ou un texte au message ouvert par le logiciel de messagerie. encodeURIComponent
// neutralise ? & = # et les espaces ; on garde seulement @ lisible (toutes les messageries le
// comprennent encodé ou non).
export function mailtoHref(email: string): string {
  return `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;
}
