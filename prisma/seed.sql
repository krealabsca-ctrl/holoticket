-- Datos iniciales: Estadio Monumental, zonas, evento y precios
-- Ejecutar DESPUÉS de migration.sql
INSERT INTO `Venue` (id, name, city, sport, lat, lng) VALUES
 ('ven_monumental', 'Estadio Monumental Simón Bolívar', 'La Rinconada, Caracas', 'BASEBALL', 10.4189, -66.9586);

INSERT INTO `Zone` (id, venueId, code, name, color) VALUES
 ('zon_pb', 'ven_monumental', 'PB', 'Palco Home',       '#F59E0B'),
 ('zon_p1', 'ven_monumental', 'P1', 'Platea 1ra base',  '#3B82F6'),
 ('zon_p3', 'ven_monumental', 'P3', 'Platea 3ra base',  '#3B82F6'),
 ('zon_mc', 'ven_monumental', 'MC', 'Medio central',    '#8B5CF6'),
 ('zon_m1', 'ven_monumental', 'M1', 'Medio derecho',    '#10B981'),
 ('zon_m3', 'ven_monumental', 'M3', 'Medio izquierdo',  '#10B981'),
 ('zon_gd', 'ven_monumental', 'GD', 'Gradas derecha',   '#EF4444'),
 ('zon_gi', 'ven_monumental', 'GI', 'Gradas izquierda', '#EF4444');

INSERT INTO `Event` (id, venueId, title, homeTeam, awayTeam, startsAt, status) VALUES
 ('leones-vs-magallanes', 'ven_monumental', 'Clásico: Leones vs Magallanes', 'Leones', 'Magallanes', '2026-12-20 23:00:00', 'ON_SALE');

INSERT INTO `ZonePrice` (id, eventId, zoneCode, priceUsd) VALUES
 ('zp_pb', 'leones-vs-magallanes', 'PB', 60.00), ('zp_p1', 'leones-vs-magallanes', 'P1', 35.00),
 ('zp_p3', 'leones-vs-magallanes', 'P3', 35.00), ('zp_mc', 'leones-vs-magallanes', 'MC', 25.00),
 ('zp_m1', 'leones-vs-magallanes', 'M1', 18.00), ('zp_m3', 'leones-vs-magallanes', 'M3', 18.00),
 ('zp_gd', 'leones-vs-magallanes', 'GD', 10.00), ('zp_gi', 'leones-vs-magallanes', 'GI', 10.00);
