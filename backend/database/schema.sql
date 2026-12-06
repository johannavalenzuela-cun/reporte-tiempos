-- TempoCheck - esquema de base de datos (PostgreSQL)
-- La app crea las tablas sola con el script de seed, este archivo es para tenerlo de referencia
-- o para crearlas a mano:  psql -U postgres -d tempocheck -f schema.sql

CREATE TABLE centros_costo (
    id          SERIAL PRIMARY KEY,
    codigo      VARCHAR(20)  NOT NULL UNIQUE,
    nombre      VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255)
);

CREATE TABLE cargos (
    id     SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    area   VARCHAR(100) NOT NULL
);

CREATE TABLE empleados (
    id              SERIAL PRIMARY KEY,
    documento       VARCHAR(15)  NOT NULL UNIQUE,
    nombres         VARCHAR(80)  NOT NULL,
    apellidos       VARCHAR(80)  NOT NULL,
    email           VARCHAR(120) NOT NULL UNIQUE,
    telefono        VARCHAR(15),
    fecha_ingreso   DATE         NOT NULL,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    cargo_id        INTEGER      NOT NULL REFERENCES cargos(id) ON DELETE RESTRICT,
    centro_costo_id INTEGER      NOT NULL REFERENCES centros_costo(id) ON DELETE RESTRICT,
    jefe_id         INTEGER      REFERENCES empleados(id) ON DELETE SET NULL
);

CREATE TABLE usuarios (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol           VARCHAR(20)  NOT NULL,
    activo        BOOLEAN      NOT NULL DEFAULT TRUE,
    empleado_id   INTEGER UNIQUE REFERENCES empleados(id) ON DELETE CASCADE,
    CONSTRAINT ck_usuario_rol CHECK (rol IN ('RRHH', 'SUPERVISOR', 'EMPLEADO'))
);

CREATE TABLE marcaciones (
    id           SERIAL PRIMARY KEY,
    empleado_id  INTEGER     NOT NULL REFERENCES empleados(id) ON DELETE CASCADE,
    fecha        DATE        NOT NULL,
    hora_entrada TIME        NOT NULL,
    hora_salida  TIME,
    origen       VARCHAR(10) NOT NULL DEFAULT 'APP',
    observacion  VARCHAR(255),
    creado       TIMESTAMP   NOT NULL DEFAULT now(),
    actualizado  TIMESTAMP,
    CONSTRAINT uq_marcacion_empleado_fecha UNIQUE (empleado_id, fecha),
    CONSTRAINT ck_marcacion_origen CHECK (origen IN ('APP', 'MANUAL'))
);

CREATE INDEX ix_marcaciones_empleado_id ON marcaciones (empleado_id);
CREATE INDEX ix_marcaciones_fecha ON marcaciones (fecha);

CREATE TABLE festivos (
    id     SERIAL PRIMARY KEY,
    fecha  DATE         NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL
);
