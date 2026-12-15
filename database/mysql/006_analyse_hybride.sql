-- =====================================================================
-- CAIP — version 6 : analyse hybride
-- Une note par document (CV et lettre), offre d'emploi facultative, et
-- propositions de réécriture que le candidat accepte ou refuse.
-- Exécuté automatiquement par le serveur (server/db.js, migration 6).
-- =====================================================================

ALTER TABLE analyse ADD COLUMN score_cv INT NULL;
ALTER TABLE analyse ADD COLUMN score_lettre INT NULL;
ALTER TABLE analyse ADD COLUMN offre TEXT NULL;
ALTER TABLE analyse ADD COLUMN detail MEDIUMTEXT NULL;

ALTER TABLE recommandation ADD COLUMN document VARCHAR(10) NOT NULL DEFAULT 'cv';

-- Phrases faibles repérées par les règles, et leur réécriture proposée.
-- statut : a_proposer (repérée, pas encore réécrite), proposee, acceptee, refusee.
CREATE TABLE proposition (
    id          INT          AUTO_INCREMENT PRIMARY KEY,
    analyse_id  INT          NOT NULL,
    document    VARCHAR(10)  NOT NULL,
    ordre       INT          NOT NULL,
    avant       TEXT         NOT NULL,
    apres       TEXT,
    raison      VARCHAR(200) NOT NULL,
    statut      VARCHAR(12)  NOT NULL DEFAULT 'a_proposer',
    texte_final TEXT,
    maj_le      DATETIME,
    CHECK (document IN ('cv', 'lettre')),
    CHECK (statut IN ('a_proposer', 'proposee', 'acceptee', 'refusee')),
    FOREIGN KEY (analyse_id) REFERENCES analyse (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX proposition_par_analyse ON proposition (analyse_id, document, ordre);

-- Demandes faites à l'IA, pour limiter leur nombre par candidat et par jour.
CREATE TABLE demande_ia (
    id              INT       AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id  INT       NOT NULL,
    analyse_id      INT,
    nb_phrases      INT       NOT NULL DEFAULT 0,
    cree_le         DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX demande_ia_par_utilisateur ON demande_ia (utilisateur_id, cree_le);
