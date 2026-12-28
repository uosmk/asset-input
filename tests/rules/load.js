/* src의 셈 파일만 떼어 불러요. 화면도 서버도 없이 숫자만 시험할 수 있어요 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const NAMES = ['KINDS', 'kindOf', 'isDebt', 'isWild', 'isSteady', 'daysBetween', 'monthsBetween', 'active', 'shareAt', 'selfPart', 'monAt', 'paidTimes', 'RULES'];
module.exports = function () {
  const src = ['01-kinds.js', '01-rules.js'].map(f => fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8')).join('\n');
  return vm.runInNewContext('(function () {\n' + src + '\nreturn { ' + NAMES.map(n => n + ': ' + n).join(', ') + ' };\n})()', {});
};
