-- inside Docker, "localhost" means the same container, so use the service name
UPDATE routes SET target_url = 'http://mock:4000' WHERE target_url = 'http://localhost:4000';