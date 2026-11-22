-- =====================================================================
-- CAIP — version 5 : formations des centres partenaires
-- Une formation se suit au centre (sessions), en ligne (leçons), ou les deux.
-- Exécuté automatiquement par le serveur (server/db.js, migration 5).
-- =====================================================================

-- Compte d'un centre partenaire : rôle « centre » relié à sa fiche partenaire.
ALTER TABLE utilisateur ADD COLUMN centre_id INT NULL;

CREATE TABLE formation (
    id                  INT          AUTO_INCREMENT PRIMARY KEY,
    centre_id           INT          NOT NULL,
    titre               VARCHAR(200) NOT NULL,
    secteur             VARCHAR(120) NOT NULL DEFAULT 'Tous secteurs',
    description         TEXT         NOT NULL,
    competences         TEXT         NOT NULL,
    prerequis           VARCHAR(500),
    site_url            VARCHAR(500),
    au_centre           TINYINT(1)   NOT NULL DEFAULT 1,
    en_ligne            TINYINT(1)   NOT NULL DEFAULT 0,
    statut              VARCHAR(12)  NOT NULL DEFAULT 'en_attente',
    motif_correction    VARCHAR(500),
    publiee_le          DATETIME,
    cree_le             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modifie_le          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (statut IN ('brouillon', 'en_attente', 'publiee', 'a_corriger')),
    CHECK (au_centre = 1 OR en_ligne = 1),
    FOREIGN KEY (centre_id) REFERENCES centre_partenaire (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX formation_par_statut ON formation (statut, centre_id);

-- Sessions au centre (dates, lieu, places).
CREATE TABLE session_formation (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    formation_id    INT          NOT NULL,
    debut           DATE         NOT NULL,
    fin             DATE         NOT NULL,
    horaires        VARCHAR(80),
    lieu            VARCHAR(200) NOT NULL,
    places          INT          NOT NULL,
    cree_le         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (fin >= debut),
    CHECK (places > 0),
    FOREIGN KEY (formation_id) REFERENCES formation (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Inscriptions des candidats à une session au centre.
CREATE TABLE inscription (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    session_id      INT          NOT NULL,
    candidat_id     INT          NOT NULL,
    statut          VARCHAR(10)  NOT NULL DEFAULT 'demandee',
    message         VARCHAR(500),
    presence        VARCHAR(40),
    terminee_le     DATETIME,
    cree_le         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modifie_le      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, candidat_id),
    CHECK (statut IN ('demandee', 'confirmee', 'refusee', 'annulee')),
    FOREIGN KEY (session_id) REFERENCES session_formation (id) ON DELETE CASCADE,
    FOREIGN KEY (candidat_id) REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Leçons de la version en ligne. La vidéo viendra plus tard (video_url vide).
CREATE TABLE lecon (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    formation_id    INT          NOT NULL,
    ordre           INT          NOT NULL,
    titre           VARCHAR(200) NOT NULL,
    resume          TEXT,
    duree_min       INT,
    video_url       VARCHAR(500),
    FOREIGN KEY (formation_id) REFERENCES formation (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX lecon_par_formation ON lecon (formation_id, ordre);

-- Suivi en ligne : formation commencée, leçons vues, formation terminée.
CREATE TABLE suivi_en_ligne (
    candidat_id     INT          NOT NULL,
    formation_id    INT          NOT NULL,
    commence_le     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    termine_le      DATETIME,
    PRIMARY KEY (candidat_id, formation_id),
    FOREIGN KEY (candidat_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    FOREIGN KEY (formation_id) REFERENCES formation (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lecon_vue (
    candidat_id     INT          NOT NULL,
    lecon_id        INT          NOT NULL,
    vue_le          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (candidat_id, lecon_id),
    FOREIGN KEY (candidat_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    FOREIGN KEY (lecon_id) REFERENCES lecon (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
