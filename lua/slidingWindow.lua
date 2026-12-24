-- ARGV[3] = unique id, so two requests never overwrite each other
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local t = redis.call('TIME')
local now = t[1] + t[2] / 1000000

-- forget requests that are outside the window
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
local count = redis.call('ZCARD', KEYS[1])

local allowed = 0
if count < limit then
  allowed = 1
  redis.call('ZADD', KEYS[1], now, ARGV[3])
  count = count + 1
  redis.call('EXPIRE', KEYS[1], window + 1)
end

return { allowed, math.max(0, limit - count) }
