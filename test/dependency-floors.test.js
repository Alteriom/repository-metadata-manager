'use strict';

// Security floors for advisories that reached a resolved version in
// package-lock.json. A lockfile regeneration or a downgrade that resolves below
// a floor fails here instead of shipping the advisory again. Everything except
// cross-spawn is a runtime dependency of the MCP server through
// @modelcontextprotocol/sdk.

const fs = require('fs');
const path = require('path');

const FLOORS = [
    { name: 'body-parser', min: '2.4.0', advisory: 'GHSA-27r3-jxmh-p828' },
    { name: 'zod', min: '4.6.6', advisory: 'GHSA-mrhx-c7xc-m3w5' },
    {
        name: 'hono',
        min: '4.13.16',
        advisory: 'GHSA-46wx-v44x-9hh2 and others',
    },
    {
        name: '@hono/node-server',
        min: '2.1.6',
        advisory: 'GHSA-qv5m-9pm6-hqp3, GHSA-jpvv-r467-5p4w',
    },
    {
        name: 'fast-uri',
        min: '3.1.9',
        advisory: 'GHSA-w74x-v6f9-j3xg and others',
    },
    { name: 'cross-spawn', min: '7.1.0', advisory: 'GHSA-ghv9-86vm-4v8m' },
];

const lock = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'package-lock.json'), 'utf8')
);

function compare(a, b) {
    const pa = a.split('-')[0].split('.').map(Number);
    const pb = b.split('-')[0].split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
}

function resolvedVersions(name) {
    return Object.entries(lock.packages)
        .filter(
            ([key]) =>
                key === `node_modules/${name}` ||
                key.endsWith(`/node_modules/${name}`)
        )
        .map(([, value]) => value.version)
        .filter(Boolean);
}

describe('lockfile security floors', () => {
    it.each(FLOORS)(
        'resolves every $name at or above $min ($advisory)',
        ({ name, min }) => {
            const versions = resolvedVersions(name);
            expect(versions.length).toBeGreaterThan(0);
            const below = versions.filter(
                (version) => compare(version, min) < 0
            );
            expect(below).toEqual([]);
        }
    );
});
