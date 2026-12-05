import test from 'node:test';
import assert from 'node:assert/strict';
import { runValidation } from '../src/utils/validators/index.js';
import { runAntiCheatChecks } from '../src/utils/validators/AntiCheatValidator.js';

const ROCKET_LESSON = {
  id: '62',
  slug: 'dp-for-loop-menghitung-mundur',
  title: 'For Loop: Menghitung Mundur',
  language: 'javascript',
  validation_type: 'stdout',
  practice: JSON.stringify({
    title: 'Peluncuran Roket',
    instruction: 'Hitung mundur dari 10!',
    initial_code: '// 🎯 TANTANGAN: Peluncuran Roket\n',
    solution_code: 'for (let i = 10; i >= 1; i--) {\n  console.log(i);\n}\nconsole.log("Selesai!");\n',
    test_cases: [
      {
        input: '',
        expected_output: '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nSelesai!',
        is_hidden: false,
      },
    ],
  }),
  test_cases: [
    {
      input: '',
      expected_output: '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nSelesai!',
      is_hidden: false,
    },
  ],
};

const ROCKET_STDOUT = [
  { type: 'log', text: '10' },
  { type: 'log', text: '9' },
  { type: 'log', text: '8' },
  { type: 'log', text: '7' },
  { type: 'log', text: '6' },
  { type: 'log', text: '5' },
  { type: 'log', text: '4' },
  { type: 'log', text: '3' },
  { type: 'log', text: '2' },
  { type: 'log', text: '1' },
  { type: 'log', text: 'Selesai!' },
];

test('blocks hardcoded 11x console.log cheat on For Loop: Menghitung Mundur', async () => {
  const cheatCode = [
    'console.log("10");',
    'console.log("9");',
    'console.log("8");',
    'console.log("7");',
    'console.log("6");',
    'console.log("5");',
    'console.log("4");',
    'console.log("3");',
    'console.log("2");',
    'console.log("1");',
    'console.log("Selesai!");',
  ].join('\n');

  const out = [...ROCKET_STDOUT];
  const passed = await runValidation('stdout', ROCKET_LESSON.test_cases, out, cheatCode, ROCKET_LESSON);
  assert.equal(passed, false);
  assert.ok(out.some((e) => e.type === 'error' && e.text.includes('for')));
});

test('blocks packed newline string cheat & comment/string-literal keyword spoof', async () => {
  const spoofCode = `
    // for (let i = 10; i >= 1; i--) {}
    const fake = "for (let i = 10; i >= 1; i--)";
    console.log("10\\n9\\n8\\n7\\n6\\n5\\n4\\n3\\n2\\n1\\nSelesai!");
  `;
  const out = [{ type: 'log', text: '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nSelesai!' }];
  const passed = await runValidation('stdout', ROCKET_LESSON.test_cases, out, spoofCode, ROCKET_LESSON);
  assert.equal(passed, false);
});

test('accepts genuine for loop solution on For Loop: Menghitung Mundur', async () => {
  const validCode = `
    for (let i = 10; i >= 1; i--) {
      console.log(i);
    }
    console.log("Selesai!");
  `;
  const out = [...ROCKET_STDOUT];
  const passed = await runValidation('stdout', ROCKET_LESSON.test_cases, out, validCode, ROCKET_LESSON);
  assert.equal(passed, true);
});

test('blocks hardcoded Python print spam when solution uses loop, accepts real loop', async () => {
  const pyLesson = {
    slug: 'py-loop-angka',
    title: 'Perulangan For di Python',
    language: 'python',
    practice: JSON.stringify({
      solution_code: 'for i in range(1, 6):\n    print(i)\n',
      test_cases: [{ input: '', expected_output: '1\n2\n3\n4\n5' }],
    }),
    test_cases: [{ input: '', expected_output: '1\n2\n3\n4\n5' }],
  };

  const cheatPy = 'print(1)\nprint(2)\nprint(3)\nprint(4)\nprint(5)\n';
  const pyOut = ['1', '2', '3', '4', '5'].map((t) => ({ type: 'log', text: t }));
  assert.equal(await runValidation('stdout', pyLesson.test_cases, [...pyOut], cheatPy, pyLesson), false);

  const validPy = 'for n in range(1, 6):\n    print(n)\n';
  assert.equal(await runValidation('stdout', pyLesson.test_cases, [...pyOut], validPy, pyLesson), true);
});

test('blocks switch and if-else bypasses when topic and solution explicitly require them', async () => {
  const switchLesson = {
    slug: 'dp-switch-case',
    title: 'Percabangan Switch Case',
    language: 'javascript',
    practice: JSON.stringify({
      solution_code: 'const hari = 1;\nswitch (hari) { case 1: console.log("Senin"); break; }',
      test_cases: [{ input: '', expected_output: 'Senin' }],
    }),
    test_cases: [{ input: '', expected_output: 'Senin' }],
  };

  assert.equal(
    await runValidation('stdout', switchLesson.test_cases, [{ type: 'log', text: 'Senin' }], 'console.log("Senin");', switchLesson),
    false
  );
  assert.equal(
    await runValidation('stdout', switchLesson.test_cases, [{ type: 'log', text: 'Senin' }], 'switch (1) { case 1: console.log("Senin"); break; }', switchLesson),
    true
  );

  const ifLesson = {
    slug: 'dp-if-else-nilai',
    title: 'Percabangan If Else Nilai',
    language: 'javascript',
    practice: JSON.stringify({
      solution_code: 'const nilai = 85;\nif (nilai >= 75) { console.log("Lulus"); } else { console.log("Gagal"); }',
      test_cases: [{ input: '', expected_output: 'Lulus' }],
    }),
    test_cases: [{ input: '', expected_output: 'Lulus' }],
  };

  assert.equal(
    await runValidation('stdout', ifLesson.test_cases, [{ type: 'log', text: 'Lulus' }], 'console.log("Lulus");', ifLesson),
    false
  );
  // Ternary is a legitimate conditional alternative
  assert.equal(
    await runValidation('stdout', ifLesson.test_cases, [{ type: 'log', text: 'Lulus' }], 'const n = 85; console.log(n >= 75 ? "Lulus" : "Gagal");', ifLesson),
    true
  );
});

test('blocks function bypass on function lesson, accepts both function declaration and arrow function', async () => {
  const fnLesson = {
    slug: 'dp-fungsi-sapa',
    title: 'Membuat Fungsi Sapaan',
    language: 'javascript',
    practice: JSON.stringify({
      solution_code: 'function sapa(nama) { return "Halo " + nama; }\nconsole.log(sapa("Budi"));',
      test_cases: [{ input: '', expected_output: 'Halo Budi' }],
    }),
    test_cases: [{ input: '', expected_output: 'Halo Budi' }],
  };

  assert.equal(
    await runValidation('stdout', fnLesson.test_cases, [{ type: 'log', text: 'Halo Budi' }], 'console.log("Halo Budi");', fnLesson),
    false
  );
  assert.equal(
    await runValidation('stdout', fnLesson.test_cases, [{ type: 'log', text: 'Halo Budi' }], 'const sapa = (nama) => "Halo " + nama;\nconsole.log(sapa("Budi"));', fnLesson),
    true
  );
});

test('does NOT produce false positives on beginner non-loop print lessons', async () => {
  const introLesson = {
    slug: 'dp-hello-world',
    title: 'Mencetak Output Dasar',
    language: 'javascript',
    practice: JSON.stringify({
      solution_code: 'console.log("Halo");\nconsole.log("Dunia");\nconsole.log("GameZ");',
      test_cases: [{ input: '', expected_output: 'Halo\nDunia\nGameZ' }],
    }),
    test_cases: [{ input: '', expected_output: 'Halo\nDunia\nGameZ' }],
  };

  const out = [{ type: 'log', text: 'Halo' }, { type: 'log', text: 'Dunia' }, { type: 'log', text: 'GameZ' }];
  assert.equal(
    await runValidation('stdout', introLesson.test_cases, out, 'console.log("Halo");\nconsole.log("Dunia");\nconsole.log("GameZ");', introLesson),
    true
  );
});

test('required_keywords syntax check cannot be bypassed via string literal', async () => {
  const lesson = {
    slug: 'dp-custom-kw',
    title: 'Latihan Khusus',
    language: 'javascript',
    practice: JSON.stringify({
      required_keywords: ['for'],
      test_cases: [{ input: '', expected_output: 'OK' }],
    }),
    test_cases: [{ input: '', expected_output: 'OK' }],
  };

  const spoof = 'const trick = "for"; console.log("OK");';
  assert.equal(await runValidation('stdout', lesson.test_cases, [{ type: 'log', text: 'OK' }], spoof, lesson), false);

  const real = 'for (let i = 0; i < 1; i++) { console.log("OK"); }';
  assert.equal(await runValidation('stdout', lesson.test_cases, [{ type: 'log', text: 'OK' }], real, lesson), true);
});

test('strict challenge mode blocks loose substring stdout dump and enforces anti_cheat_meta without solution_code', async () => {
  const sanitizedChallengeLesson = {
    slug: 'challenge-sum-even',
    title: 'Jumlah Bilangan Genap',
    language: 'javascript',
    practice: JSON.stringify({
      initial_code: '// tulis solusi\n',
      has_hints: true,
      anti_cheat_meta: {
        uses_loop: true,
        uses_for: true,
        uses_while: false,
        uses_switch: false,
        uses_conditional: true,
        uses_function: false,
        solution_print_count: 1,
      },
      test_cases: [{ input: '', expected_output: '42' }],
    }),
    test_cases: [{ input: '', expected_output: '42' }],
  };

  // 1. Strict mode blocks dumping extra output containing "42"
  assert.equal(
    await runValidation(
      'stdout',
      sanitizedChallengeLesson.test_cases,
      [{ type: 'log', text: '0 1 2 42 99 100' }],
      'for (let i = 0; i < 1; i++) { console.log("0 1 2 42 99 100"); }',
      sanitizedChallengeLesson,
      { strict: true }
    ),
    false
  );

  // 2. Strict mode blocks hardcoded single print without loop/logic using server anti_cheat_meta
  assert.equal(
    await runValidation(
      'stdout',
      sanitizedChallengeLesson.test_cases,
      [{ type: 'log', text: '42' }],
      'console.log(42);',
      sanitizedChallengeLesson,
      { strict: true }
    ),
    false
  );

  // 3. Genuine loop solution with exact output passes in strict mode
  assert.equal(
    await runValidation(
      'stdout',
      sanitizedChallengeLesson.test_cases,
      [{ type: 'log', text: '42' }],
      'let total = 0; for (let i = 2; i <= 12; i += 2) { total += i; } console.log(total);',
      sanitizedChallengeLesson,
      { strict: true }
    ),
    true
  );
});
