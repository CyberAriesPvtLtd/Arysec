'use strict';

const net = require('net');

/**
 * Cloudflare's published address ranges (cloudflare.com/ips).
 *
 * The domains go through Cloudflare before they reach Vercel, and Vercel replaces
 * X-Forwarded-For with the address that called it. Without this, every visitor would
 * appear to be Cloudflare and strangers would share one rate limit.
 */
const RANGES = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
  '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
  '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
  '2a06:98c0::/29', '2c0f:f248::/32',
];

const cloudflare = new net.BlockList();
for (const range of RANGES) {
  const [address, bits] = range.split('/');
  cloudflare.addSubnet(address, Number(bits), address.includes(':') ? 'ipv6' : 'ipv4');
}

/**
 * Express middleware: make req.ip the visitor's own address. Cloudflare's header is
 * believed only when Cloudflare is the caller, since anyone else could write it.
 */
function visitorAddress(req, res, next) {
  const caller = String(req.ip || '').replace(/^::ffff:/, '');
  const claimed = req.get('cf-connecting-ip');
  const family = net.isIP(caller);
  if (family && net.isIP(claimed || '') && cloudflare.check(caller, family === 6 ? 'ipv6' : 'ipv4')) {
    Object.defineProperty(req, 'ip', { value: claimed, configurable: true });
  }
  next();
}

module.exports = { visitorAddress };
