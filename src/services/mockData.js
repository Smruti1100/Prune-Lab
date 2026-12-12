// MOCK DATA ONLY. Used until the backend exists.
// Shaped like the placeholder response that normalizeLab() in api.js expects.
// Delete this file once the real API is connected.

export function buildMockResponse(topic) {
  return {
    __mock: true,
    id: 'mock-lab',
    briefing: {
      name: topic,
      category: 'Placeholder category',
      explanation:
        '[MOCK] This is placeholder text. The real explanation of the vulnerability will be returned by the backend and shown here.',
      how_it_works:
        '[MOCK] The attacker supplies crafted input that the application treats as part of a command or query instead of plain data.',
      impact:
        '[MOCK] Depending on the flaw, impact can range from data exposure to full account or system compromise.',
      security_info: [
        '[MOCK] Validate and sanitise all untrusted input.',
        '[MOCK] Prefer safe APIs (e.g. parameterised queries) over string building.',
        '[MOCK] Apply least privilege to the application runtime.',
      ],
    },
    lab: {
      language: 'javascript',
      code: `app.get('/users', (req, res) => {
  const name = req.query.name;

  // WARNING: user input is concatenated into the query
  const sql = "SELECT * FROM users WHERE name = '" + name + "'";

  db.query(sql, (err, rows) => {
    if (err) return res.status(500).send('Database error');
    res.json(rows);
  });
});`,
    },
    quiz: [
      {
        id: 'q1',
        question: '[MOCK] What is the root cause shown in the vulnerable snippet?',
        options: [
          'Missing HTTPS',
          'User input concatenated into a query string',
          'Weak password hashing',
          'An outdated Node.js version',
        ],
        answer_index: 1,
        explanation: 'Untrusted input is mixed directly into the query text.',
      },
      {
        id: 'q2',
        question: '[MOCK] Which fix addresses the root cause?',
        options: [
          'Parameterised queries',
          'Longer session cookies',
          'Disabling the console',
          'Adding more logging',
        ],
        answer_index: 0,
        explanation: 'Parameters keep data separate from the query structure.',
      },
    ],
    telemetry: {
      steps_executed: '3/3',
      total_cost_usd: 0.002,
      receipt_signature: 'MOCK-SIGNATURE-NOT-VERIFIABLE',
    },
  };
}