// チェック状態の定義
export const STATUS = {
  UNCHECKED: 'unchecked',
  OK: 'ok',
  NG: 'ng',
  NA: 'na',
};

export const STATUS_LABELS = {
  [STATUS.UNCHECKED]: '未確認',
  [STATUS.OK]: 'OK',
  [STATUS.NG]: 'NG',
  [STATUS.NA]: '対象外',
};

export const STATUS_ORDER = [STATUS.UNCHECKED, STATUS.OK, STATUS.NG, STATUS.NA];
