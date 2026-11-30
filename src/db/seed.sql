INSERT INTO residents (id, name, room)
VALUES ('demo', 'Демонстрація', '000')
ON CONFLICT DO NOTHING;
