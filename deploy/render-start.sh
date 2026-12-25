#!/bin/sh
set -eu
redis-server --bind 127.0.0.1 --protected-mode yes --port 6379 --save "" --appendonly no --daemonize yes --pidfile /tmp/roamora-redis.pid --logfile /tmp/roamora-redis.log
exec java -jar /app/app.jar
