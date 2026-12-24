-- KEYS[1] = this client's bucket, ARGV[1] = limit, ARGV[2] = window in seconds
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local t = redis.call('TIME')            -- Redis clock, same for every server
local now = t[1] + t[2] / 1000000

local data = redis.call('HMGET', KEYS[1], 'tokens', 'last')
local tokens = tonumber(data[1]) or limit
local last = tonumber(data[2]) or now

tokens = math.min(limit, tokens + (now - last) * (limit / window))

local allowed = 0
if tokens >= 1 then
  allowed = 1
  tokens = tokens - 1
end

redis.call('HSET', KEYS[1], 'tokens', tokens, 'last', now)
redis.call('EXPIRE', KEYS[1], window + 1)  -- remove idle clients

return { allowed, math.floor(tokens) }
