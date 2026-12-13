#!/usr/bin/env bash
cd "$(dirname "$0")"
pg_ctl -D data stop
