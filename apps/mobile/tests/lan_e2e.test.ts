import { describe, it, expect } from 'vitest';
import { WebSocketServer, WebSocket } from 'ws';

describe('Mobile to Desktop LAN Remote Sync Protocol', () => {
  it('performs pairing handshake with 6-digit PIN and executes remote command', async () => {
    // 1. Start mock Desktop LAN WebSocket server on dynamic port
    const server = new WebSocketServer({ port: 0 });
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 7890;

    const expectedPin = '482019';
    let issuedToken = '';

    server.on('connection', (ws) => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'PairRequest') {
          if (msg.payload.pin === expectedPin) {
            issuedToken = 'sess_test_12345';
            ws.send(
              JSON.stringify({
                type: 'PairResponse',
                payload: {
                  success: true,
                  session_token: issuedToken,
                  desktop_id: 'voltzity-macbook-pro',
                },
              })
            );
          } else {
            ws.send(
              JSON.stringify({
                type: 'PairResponse',
                payload: { success: false, session_token: null, desktop_id: '' },
              })
            );
          }
        } else if (msg.type === 'RemoteCommand') {
          if (msg.payload.session_token === issuedToken) {
            ws.send(
              JSON.stringify({
                type: 'CommandAck',
                payload: {
                  success: true,
                  freed_bytes: 104857600,
                  error: null,
                },
              })
            );
          }
        }
      });
    });

    // 2. Mobile client connects to Desktop LAN server
    const client = new WebSocket(`ws://127.0.0.1:${port}`);
    await new Promise<void>((resolve) => client.on('open', resolve));

    // 3. Send PairRequest with valid PIN
    const pairPromise = new Promise<any>((resolve) => {
      client.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    client.send(
      JSON.stringify({
        type: 'PairRequest',
        payload: {
          device_name: "Mac's iPhone",
          pin: expectedPin,
        },
      })
    );

    const pairResponse = await pairPromise;
    expect(pairResponse.type).toBe('PairResponse');
    expect(pairResponse.payload.success).toBe(true);
    expect(pairResponse.payload.session_token).toBe('sess_test_12345');

    // 4. Send RemoteCommand with session token
    const ackPromise = new Promise<any>((resolve) => {
      client.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    client.send(
      JSON.stringify({
        type: 'RemoteCommand',
        payload: {
          session_token: pairResponse.payload.session_token,
          action: 'PurgeRam',
          target: null,
        },
      })
    );

    const ack = await ackPromise;
    expect(ack.type).toBe('CommandAck');
    expect(ack.payload.success).toBe(true);
    expect(ack.payload.freed_bytes).toBe(104857600);

    // Clean up
    client.close();
    server.close();
  });
});
