# Мутації

Мутантів: 153. Убито: 78. Вижило: 75. Рахунок: 50.98%.

Команда: `make mutation`.

Клас — один із: реальна прогалина, еквівалентний, прийнятний.
«До» — розбір на момент виявлення; «після» — після виправлення критерію/тесту.

| Файл | Id | Мутатор | Рядок | Заміна | Статус | Клас до | Клас після |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `src/domain/parcel.js` | 0 | ArrayDeclaration | 1 | `[]` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 1 | StringLiteral | 2 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 2 | StringLiteral | 3 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 3 | StringLiteral | 4 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 4 | StringLiteral | 5 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 5 | ObjectLiteral | 8 | `{}` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 6 | ArrayDeclaration | 9 | `[]` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 7 | StringLiteral | 9 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 8 | StringLiteral | 9 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 9 | StringLiteral | 9 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 10 | ArrayDeclaration | 10 | `[]` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 11 | StringLiteral | 10 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 12 | StringLiteral | 10 | `""` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 13 | ArrayDeclaration | 11 | `["Stryker was here"]` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 14 | ArrayDeclaration | 12 | `["Stryker was here"]` | Killed | реальна прогалина | реальна прогалина |
| `src/domain/parcel.js` | 15 | BlockStatement | 15 | `{}` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 16 | ConditionalExpression | 16 | `true` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 17 | ConditionalExpression | 16 | `false` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 18 | LogicalOperator | 16 | `status !== 'received' && !STATUSES.includes(status)` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 19 | ConditionalExpression | 16 | `false` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 20 | EqualityOperator | 16 | `status === 'received'` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 21 | StringLiteral | 16 | `""` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 22 | BooleanLiteral | 16 | `STATUSES.includes(status)` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 23 | BlockStatement | 16 | `{}` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 25 | StringLiteral | 17 | ```` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 26 | BlockStatement | 21 | `{}` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 27 | ConditionalExpression | 23 | `true` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 28 | ConditionalExpression | 23 | `false` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 29 | LogicalOperator | 23 | `!allowed && !allowed.includes(to)` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 30 | BooleanLiteral | 23 | `allowed` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 31 | BooleanLiteral | 23 | `allowed.includes(to)` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 32 | BlockStatement | 23 | `{}` | Killed | прийнятний | прийнятний |
| `src/domain/parcel.js` | 34 | StringLiteral | 24 | ```` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 35 | BlockStatement | 5 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 36 | BooleanLiteral | 7 | `ctx?.businessProcessId` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 37 | ConditionalExpression | 7 | `true` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 38 | ConditionalExpression | 7 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 39 | OptionalChaining | 7 | `ctx.businessProcessId` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 40 | BlockStatement | 7 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 41 | StringLiteral | 8 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 42 | StringLiteral | 8 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 43 | BooleanLiteral | 10 | `ctx.actor` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 44 | ConditionalExpression | 10 | `true` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 45 | ConditionalExpression | 10 | `false` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 46 | BlockStatement | 10 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 47 | StringLiteral | 11 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 48 | StringLiteral | 11 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 49 | BlockStatement | 15 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 50 | ConditionalExpression | 16 | `true` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 51 | ConditionalExpression | 16 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 52 | LogicalOperator | 16 | `(!input \|\| typeof input !== 'object') && Array.isArray(input)` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 53 | ConditionalExpression | 16 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 54 | LogicalOperator | 16 | `!input && typeof input !== 'object'` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 55 | BooleanLiteral | 16 | `input` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 56 | ConditionalExpression | 16 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 57 | EqualityOperator | 16 | `typeof input === 'object'` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 58 | StringLiteral | 16 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 59 | BlockStatement | 16 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 60 | BlockStatement | 19 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 61 | ConditionalExpression | 21 | `true` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 62 | ConditionalExpression | 21 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 63 | LogicalOperator | 21 | `(input[field] === undefined \|\| input[field] === null) && input[field] === ''` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 64 | ConditionalExpression | 21 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 65 | LogicalOperator | 21 | `input[field] === undefined && input[field] === null` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 66 | ConditionalExpression | 21 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 67 | EqualityOperator | 21 | `input[field] !== undefined` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 68 | ConditionalExpression | 22 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 69 | EqualityOperator | 22 | `input[field] !== null` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 70 | ConditionalExpression | 23 | `false` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 71 | EqualityOperator | 23 | `input[field] !== ''` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 72 | StringLiteral | 23 | `"Stryker was here!"` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 73 | BlockStatement | 24 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 74 | BlockStatement | 30 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 75 | ObjectLiteral | 31 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 76 | BlockStatement | 32 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 77 | CallExpression | 33 | `;` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 79 | ArrayDeclaration | 36 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 80 | StringLiteral | 36 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 81 | StringLiteral | 36 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 82 | StringLiteral | 36 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 83 | StringLiteral | 37 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 84 | StringLiteral | 38 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 86 | StringLiteral | 40 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 87 | StringLiteral | 40 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 88 | ObjectLiteral | 40 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 89 | BlockStatement | 44 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 90 | CallExpression | 45 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 92 | ArrayDeclaration | 48 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 93 | StringLiteral | 48 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 94 | StringLiteral | 48 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 95 | StringLiteral | 48 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 96 | StringLiteral | 49 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 97 | StringLiteral | 50 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 99 | StringLiteral | 52 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 100 | StringLiteral | 52 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 101 | ObjectLiteral | 52 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 102 | BlockStatement | 56 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 103 | CallExpression | 57 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 105 | ArrayDeclaration | 60 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 106 | StringLiteral | 60 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 107 | StringLiteral | 60 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 108 | StringLiteral | 60 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 109 | StringLiteral | 60 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 110 | StringLiteral | 60 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 111 | StringLiteral | 61 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 112 | StringLiteral | 62 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 114 | StringLiteral | 64 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 115 | StringLiteral | 64 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 116 | ObjectLiteral | 64 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 117 | BlockStatement | 68 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 118 | CallExpression | 69 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 120 | ArrayDeclaration | 70 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 121 | StringLiteral | 70 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 122 | StringLiteral | 70 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 123 | StringLiteral | 70 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 124 | StringLiteral | 70 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 126 | StringLiteral | 71 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 127 | StringLiteral | 71 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 128 | ObjectLiteral | 71 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 129 | BlockStatement | 75 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 130 | CallExpression | 76 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 132 | ArrayDeclaration | 77 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 133 | StringLiteral | 77 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 134 | StringLiteral | 77 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 135 | StringLiteral | 77 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 136 | StringLiteral | 77 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 138 | StringLiteral | 78 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 139 | StringLiteral | 78 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 140 | ObjectLiteral | 78 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 141 | BlockStatement | 82 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 142 | CallExpression | 83 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 144 | ArrayDeclaration | 84 | `[]` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 145 | StringLiteral | 84 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 146 | StringLiteral | 84 | `""` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 147 | StringLiteral | 84 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 148 | StringLiteral | 84 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 150 | StringLiteral | 85 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 151 | StringLiteral | 85 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 152 | ObjectLiteral | 85 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 153 | BlockStatement | 89 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 154 | CallExpression | 90 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 156 | StringLiteral | 91 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 157 | StringLiteral | 91 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 158 | ObjectLiteral | 91 | `{}` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 159 | BlockStatement | 95 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 160 | CallExpression | 96 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 162 | StringLiteral | 97 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 163 | StringLiteral | 97 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 164 | BlockStatement | 101 | `{}` | Killed | прийнятний | прийнятний |
| `src/services/hold.js` | 165 | CallExpression | 102 | `;` | Survived | реальна прогалина | реальна прогалина |
| `src/services/hold.js` | 167 | StringLiteral | 103 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 168 | StringLiteral | 103 | `""` | Survived | еквівалентний | еквівалентний |
| `src/services/hold.js` | 169 | ObjectLiteral | 103 | `{}` | Survived | еквівалентний | еквівалентний |

## Покриття гілок

Гілки: **85.35%** (рядки 95.1%, функції 100%). Деталі: `reports/coverage.md`.

