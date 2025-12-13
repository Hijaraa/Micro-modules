
**Important :** Ne jamais inclure `secretDetections` dans les requêtes PUT/POST de ParsedLog.

### Executer cette cmd pour lancer un conteneur PostgreSQL
docker run --name microdb1-postgres -e POSTGRES_DB=microDb1  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=1234 -p 5432:5432 -d postgres:16

### Se connecter à PostgreSQL
docker exec -it postgres_db1 psql -U postgres -d microDb1


