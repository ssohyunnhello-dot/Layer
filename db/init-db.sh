#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE DATABASE rails8full_production_queue;
  GRANT ALL PRIVILEGES ON DATABASE rails8full_production_queue TO rails8full;

  CREATE DATABASE rails8full_production_cache;
  GRANT ALL PRIVILEGES ON DATABASE rails8full_production_cache TO rails8full;

  CREATE DATABASE rails8full_production_cable;
  GRANT ALL PRIVILEGES ON DATABASE rails8full_production_cable TO rails8full;
EOSQL
