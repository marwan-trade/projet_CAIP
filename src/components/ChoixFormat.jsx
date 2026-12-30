import { Button, Modal } from './ui.jsx';
import Icon from './Icon.jsx';

// Fenêtre « Télécharger » : PDF (prêt à envoyer) ou Word (modifiable).
// lien(format) renvoie l'adresse du fichier ; onFait est appelé après le clic.
export default function ChoixFormat({ titre = 'Télécharger', nom, lien, onClose, onFait }) {
  const choix = [
    { format: 'pdf', titre: 'PDF', detail: 'Prêt à envoyer aux recruteurs. La mise en page reste identique partout.', icone: 'doc' },
    { format: 'docx', titre: 'Word (.docx)', detail: 'Modifiable dans Word, LibreOffice ou Google Docs.', icone: 'docLines' },
  ];
  return (
    <Modal titre={titre} onClose={onClose} actions={<Button variant="secondary" onClick={onClose}>Fermer</Button>}>
      {nom && <p className="muted" style={{ marginTop: 0 }}>{nom}</p>}
      <div className="format-choix">
        {choix.map((c) => (
          <a key={c.format} className="format-choix__item" href={lien(c.format)} download onClick={() => setTimeout(() => onFait?.(c.format), 300)}>
            <Icon name={c.icone} size={26} />
            <span className="stack" style={{ '--gap': '2px' }}>
              <strong>{c.titre}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{c.detail}</span>
            </span>
            <Icon name="download" size={20} />
          </a>
        ))}
      </div>
    </Modal>
  );
}
