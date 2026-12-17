import net from 'node:net';

export interface CapturedSmtpMessage {
  mailFrom: string;
  rcptTo: string[];
  raw: string;
  subject: string;
  html: string;
  text: string;
  resetUrl: string | null;
}

function decodeQuotedPrintable(input: string): string {
  const unfolded = input.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const charCode = unfolded.charCodeAt(i);
      if (charCode < 128) {
        bytes.push(charCode);
      } else {
        const utf8 = Buffer.from(unfolded[i], 'utf8');
        for (const b of utf8) bytes.push(b);
      }
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

function parseSmtpRaw(raw: string): Pick<CapturedSmtpMessage, 'subject' | 'html' | 'text' | 'resetUrl'> {
  const unstuffed = raw.replace(/\r\n\./g, '\r\n.').replace(/^\.\./gm, '.');
  const normalized = unstuffed.replace(/\r\n/g, '\n');
  const splitIdx = normalized.indexOf('\n\n');
  const headerBlock = splitIdx >= 0 ? normalized.slice(0, splitIdx) : normalized;
  const bodyBlock = splitIdx >= 0 ? normalized.slice(splitIdx + 2) : '';

  const unfoldedHeaders = headerBlock.replace(/\n[ \t]+/g, ' ');
  const subjectMatch = unfoldedHeaders.match(/^Subject:\s*(.+)$/im);
  const subject = subjectMatch ? subjectMatch[1].trim() : '';

  const decodedWhole = decodeQuotedPrintable(bodyBlock);
  const urlMatch = decodedWhole.match(/https?:\/\/[^\s"'<>]+\/reset-password\?token=[A-Za-z0-9_-]+/);

  return {
    subject,
    html: decodedWhole,
    text: decodedWhole,
    resetUrl: urlMatch ? urlMatch[0].replace(/&amp;/g, '&') : null,
  };
}

export async function startTestSmtpServer(fixedPort = 0): Promise<{
  port: number;
  messages: CapturedSmtpMessage[];
  setFailNextSend: (shouldFail: boolean) => void;
  close: () => Promise<void>;
}> {
  const messages: CapturedSmtpMessage[] = [];
  let failNextSend = false;

  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let dataBuffer = '';
    let mailFrom = '';
    let rcptTo: string[] = [];
    let authStage: 'none' | 'user' | 'pass' = 'none';

    socket.write('220 127.0.0.1 BuildVista Test SMTP Ready\r\n');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');

      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n');
          if (endIdx === -1) {
            break;
          }
          dataBuffer += buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          inData = false;

          if (failNextSend) {
            failNextSend = false;
            socket.write('554 Simulated SMTP delivery failure\r\n');
          } else {
            const parsed = parseSmtpRaw(dataBuffer);
            messages.push({
              mailFrom,
              rcptTo: [...rcptTo],
              raw: dataBuffer,
              ...parsed,
            });
            socket.write('250 2.0.0 Message accepted for delivery\r\n');
          }
          dataBuffer = '';
          mailFrom = '';
          rcptTo = [];
          continue;
        }

        const lineEnd = buffer.indexOf('\r\n');
        if (lineEnd === -1) break;
        const line = buffer.slice(0, lineEnd);
        buffer = buffer.slice(lineEnd + 2);

        if (authStage === 'user') {
          authStage = 'pass';
          socket.write('334 UGFzc3dvcmQ6\r\n');
          continue;
        }
        if (authStage === 'pass') {
          authStage = 'none';
          socket.write('235 2.7.0 Authentication successful\r\n');
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-127.0.0.1\r\n250 AUTH PLAIN LOGIN\r\n');
        } else if (upper.startsWith('AUTH PLAIN')) {
          socket.write('235 2.7.0 Authentication successful\r\n');
        } else if (upper.startsWith('AUTH LOGIN')) {
          authStage = 'user';
          socket.write('334 VXNlcm5hbWU6\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          mailFrom = line.slice(10).trim();
          socket.write('250 2.1.0 Sender OK\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          rcptTo.push(line.slice(8).trim());
          socket.write('250 2.1.5 Recipient OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          dataBuffer = '';
          socket.write('354 Start mail input; end with <CRLF>.<CRLF>\r\n');
        } else if (upper === 'RSET') {
          mailFrom = '';
          rcptTo = [];
          socket.write('250 2.0.0 Reset OK\r\n');
        } else if (upper === 'NOOP') {
          socket.write('250 2.0.0 OK\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(fixedPort, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : fixedPort;

  return {
    port: actualPort,
    messages,
    setFailNextSend: (shouldFail: boolean) => {
      failNextSend = shouldFail;
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}
