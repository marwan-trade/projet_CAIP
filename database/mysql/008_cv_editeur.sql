-- Version 8 : CV et lettres créés dans l'éditeur de la plateforme, avec leurs versions.
-- Les données (texte saisi) sont en JSON, indépendantes du design : changer de
-- design ou de couleur ne fait rien perdre. Rien n'est jamais écrasé : chaque
-- enregistrement crée une version que le candidat peut restaurer.
CREATE TABLE document_cv (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id  INT          NOT NULL,
    type            VARCHAR(10)  NOT NULL DEFAULT 'cv',
    titre           VARCHAR(150) NOT NULL,
    metier          VARCHAR(20),
    design          VARCHAR(40)  NOT NULL,
    couleur         VARCHAR(20),
    donnees         MEDIUMTEXT   NOT NULL,
    crochets        INT          NOT NULL DEFAULT 0,
    cree_le         DATETIME     NOT NULL,
    maj_le          DATETIME     NOT NULL,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id)
);
CREATE INDEX idx_document_cv_utilisateur ON document_cv (utilisateur_id);

CREATE TABLE version_cv (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    document_id     INT          NOT NULL,
    numero          INT          NOT NULL,
    donnees         MEDIUMTEXT   NOT NULL,
    design          VARCHAR(40)  NOT NULL,
    couleur         VARCHAR(20),
    action          VARCHAR(20)  NOT NULL DEFAULT 'enregistre',
    resume          VARCHAR(400),
    cree_le         DATETIME     NOT NULL,
    FOREIGN KEY (document_id) REFERENCES document_cv(id)
);
CREATE INDEX idx_version_cv_document ON version_cv (document_id);
