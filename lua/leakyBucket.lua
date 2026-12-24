local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local t = redis.call('TIME')
local now = t[1] + t[2] / 1000000

local data = redis.call('HMGET', KEYS[1], 'water', 'last')
local water = tonumber(data[1]) or 0
local last = tonumber(data[2]) or now

water = math.max(0, water - (now - last) * (limit / window))

local allowed = 0
if water + 1 <= limit then
  allowed = 1
  water = water + 1
end

redis.call('HSET', KEYS[1], 'water', water, 'last', now)
redis.call('EXPIRE', KEYS[1], window + 1)

return { allowed, math.floor(limit - water) }
