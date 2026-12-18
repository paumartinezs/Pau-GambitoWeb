# Especificación de Seguridad Firestore — Gambito

## Invariantes de Datos
1. Ningún usuario puede leer, listar, crear, modificar o eliminar documentos bajo `/users/{userId}` si `request.auth.uid != userId` o si `request.auth.token.email_verified != true`.
2. Todo documento en `/users/{userId}/progress/{itemId}` y `/users/{userId}/analyzedGames/{gameId}` requiere la existencia previa del perfil padre `/users/{userId}` (Master Gate) y que `uid == request.auth.uid`.
3. Todas las operaciones validan longitudes máximas estrictas, identificadores con `^[a-zA-Z0-9_-]+$`, claves exactas (`hasAll` + `hasOnly`) y marcas de tiempo del servidor (`request.time`).
4. El campo `createdAt` es inmutable tras la creación (`incoming().createdAt == existing().createdAt`).
5. Los arreglos de jugadas en `analyzedGames` están acotados (`size() <= 300`).

## Dirty Dozen Payloads (Pruebas Adversarias)
1. Lectura de perfil ajeno (`/users/other_uid`).
2. Listado de colección raíz `/users` para enumerar jugadores.
3. Creación de perfil con `uid` falsificado (`uid: "victim"`).
4. Inyección de campo fantasma (`isAdmin: true`) en perfil de usuario.
5. Inyección de timestamp falsificado en `createdAt` o `updatedAt` (distinto de `request.time`).
6. Creación de progreso sin perfil padre existente.
7. Mutación de `createdAt` o `uid` durante `updateDoc` en `/users/{userId}`.
8. Creación de `itemId` o `gameId` con caracteres inválidos o longitud > 128 bytes.
9. Envío de `pgn` superior a 16.000 caracteres (resource poisoning).
10. Envío de `moves` con más de 300 elementos en `analyzedGames`.
11. Creación con `email_verified == false` en token de autenticación.
12. Listado de `analyzedGames` de otro usuario sin filtro de propietario.
