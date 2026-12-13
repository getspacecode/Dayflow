#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT=5433

# First run (or broken folder): create the database files
if [ ! -f data/PG_VERSION ]; then
  rm -rf data
  initdb -D data --username=dayflow --auth=trust
fi

pg_ctl -D data -l postgres.log -o "-k /tmp -p $PORT -c listen_addresses=127.0.0.1" start
createdb -h 127.0.0.1 -p $PORT -U dayflow dayflow 2>/dev/null || true
