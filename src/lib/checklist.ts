// カナダワーホリ（2027-04-01 入国予定）で「絶対にやること」と「ほぼ必須のこと」のチェックリスト（このアプリの中身）。
// 「カナダに行く前に絶対やること」「ほぼ必須」「着いたあとに絶対やること」の3つに分けている。
// 各項目は「やり方」（how）と、それを確認した公式ページ（links）を持つ。手続きがいくつかに分かれる項目は
// 小さなチェック（steps）を持ち、全部つけると項目も完了になる。制度は変わるので、手続きの前に必ずリンク先で確認する。
// サーバー（D1）には、変更した項目・小さなチェックの状態とメモだけを保存する。
// 以前の版から引き継いだ ID（entry-flight・city-move-out など）は、保存済みのチェックとメモがそのまま使われるよう変えていない。

export interface Source {
  label: string;
  url: string;
}

/** 項目の中の小さなチェック（手続きが分かれている項目用） */
export interface Step {
  id: string;
  label: string;
  /** 補足（何をするか・注意点） */
  detail?: string;
}

/** 相手に見せる英語のフレーズ */
export interface Phrase {
  en: string;
  ja: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  /** サーバーに記録がない場合に使う初期状態 */
  defaultChecked: boolean;
  /** やり方（手順・持ち物・注意点）。1要素が1段落 */
  how: string[];
  /** やり方の出典・手続きに使う公式ページ */
  links: Source[];
  /** 小さなチェック。全部つけると項目も完了になる */
  steps: Step[];
  /** 相手に見せる英語のフレーズ（タップで大きく表示） */
  phrases: Phrase[];
}

export interface ChecklistSection {
  id: string;
  title: string;
  items: ChecklistItem[];
}

export const DEPARTURE_DATE = '2027-04-01';
/** POE レターの期限（この日までに入国する） */
export const ENTRY_DEADLINE = '2027-05-27';
/** 最終確認日（リンク先の内容を確認した日） */
export const SOURCES_CHECKED_ON = '2026-12-12';
/** 右上のボタンから開く、聴き取りにくいときのフレーズの項目 */
export const PHRASE_ITEM_ID = 'phrase-hearing';

type ItemDef = {
  id: string;
  label: string;
  done?: boolean;
  how?: string[];
  links?: Source[];
  steps?: Step[];
  phrases?: Phrase[];
};
function items(defs: ItemDef[]): ChecklistItem[] {
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    defaultChecked: !!d.done,
    how: d.how ?? [],
    links: d.links ?? [],
    steps: d.steps ?? [],
    phrases: d.phrases ?? [],
  }));
}

// ---- よく使う公式ページ ----
const L = {
  arrival: { label: 'IRCC｜IEC: Prepare for arrival', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec/prepare-arrival.html' },
  poe: { label: 'IRCC｜How long is my POE Letter valid?', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=846&top=15' },
  poeWhat: { label: 'IRCC｜What is a port of entry (POE) letter?', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=845' },
  newPassport: { label: 'IRCC｜IEC の申請後にパスポートを新しくしたとき', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=861' },
  passportWp: { label: 'IRCC｜Work Permit の期限とパスポート', url: 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=1410' },
  startWorking: { label: 'IRCC｜IEC: Start working in Canada', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec/start-working.html' },
  extendStay: { label: 'IRCC｜ビジターとして滞在を延長する', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/extend-stay.html' },
  sin: { label: 'Service Canada｜SIN for temporary residents', url: 'https://www.canada.ca/en/employment-social-development/services/sin/temporary-residents.html' },
  sinApply: { label: 'Service Canada｜SIN の申請', url: 'https://www.canada.ca/en/employment-social-development/services/sin/apply.html' },
  sinProtect: { label: 'Service Canada｜Protect your SIN', url: 'https://www.canada.ca/en/employment-social-development/services/sin/protection.html' },
  bank: { label: 'カナダ金融消費者庁｜銀行口座の開き方', url: 'https://www.canada.ca/en/financial-consumer-agency/services/banking/opening-bank-account.html' },
  health: { label: 'IRCC｜カナダの医療制度', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/health-care.html' },
  ohip: { label: 'オンタリオ州｜OHIP の申し込み', url: 'https://www.ontario.ca/page/apply-ohip-and-get-health-card' },
  bcWh: { label: 'BC州｜ワーホリの MSP 加入条件', url: 'https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment/are-you-eligible/working-holiday-programs' },
  bcWait: { label: 'BC州｜MSP の待機期間', url: 'https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment/how-to-enrol/coverage-wait-period' },
  hcPersonal: { label: 'Health Canada｜個人用の医薬品の持ち込み（GUI-0116）', url: 'https://www.canada.ca/en/health-canada/services/drugs-health-products/compliance-enforcement/importation-exportation/personal-use-health-products-guidance/document.html' },
  hcControlled: { label: 'Health Canada｜規制薬物を含む処方薬を持って入国するとき', url: 'https://www.canada.ca/en/health-canada/services/health-concerns/controlled-substances-precursor-chemicals/controlled-substances/compliance-monitoring/travelling-into-and-out-of-canada-with-prescription-medication-containing-controlled-substances.html' },
  upExpress: { label: 'トロント・ピアソン空港｜UP Express', url: 'https://www.torontopearson.com/en/transportation-and-parking/up-express' },
  craNewcomers: { label: 'CRA｜Newcomers to Canada', url: 'https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/newcomers-canada-immigrants.html' },
  craDates: { label: 'CRA｜申告と支払いの期限', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html' },
  craT4: { label: 'CRA｜T4 などを従業員に渡す期限', url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/file-information-returns-slip-summaries/distribute-slips.html' },
  ntaDeparture: { label: '国税庁｜出国する時の準確定申告の記載例（PDF）', url: 'https://www.nta.go.jp/taxes/shiraberu/shinkoku/kisairei/2020/pdf/016.pdf' },
  ntaLeaflet: { label: '東京国税局｜国外転出を予定している給与所得者へ', url: 'https://www.nta.go.jp/about/organization/tokyo/kokugai/index.htm' },
  residentTax: { label: '総務省｜個人住民税', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/149767_03.html' },
  residentTaxAbroad: { label: '横浜市青葉区｜海外転出時の住民税', url: 'https://www.city.yokohama.lg.jp/aoba/kurashi/koseki_zei_hoken/zeikin/kojin/faq/taxqa6-9.html' },
  moveOut: { label: '大阪市｜転出届（海外へ1年以上の場合も届出）', url: 'https://www.city.osaka.lg.jp/shimin/page/0000369823.html' },
  myNumber: { label: 'マイナンバーカード総合サイト｜国外で利用する', url: 'https://www.kojinbango-card.go.jp/apprec/abroad/' },
  nhi: { label: '厚生労働省｜国民健康保険の加入・脱退', url: 'https://www.mhlw.go.jp/stf/newpage_21539.html' },
  kenpoNinkei: { label: '協会けんぽ｜任意継続', url: 'https://www.kyoukaikenpo.or.jp/benefit/voluntary_continuation/index.html' },
  pension: { label: '日本年金機構｜国民年金の任意加入の手続き', url: 'https://www.nenkin.go.jp/service/kokunen/kanyu/20140627-02.html' },
  pensionPdf: { label: '日本年金機構｜出入国する方の国民年金の手続き（PDF）', url: 'https://www.nenkin.go.jp/service/pamphlet/kokuminnenkin.files/syutsunyukoku.pdf' },
  postAbroad: { label: '日本郵便｜海外へ引っ越すときの郵便物', url: 'https://www.post.japanpost.jp/question/101.html' },
  zairyu: { label: '外務省｜在留届（ORRネット）', url: 'https://www.ezairyu.mofa.go.jp/RRnet/index.html' },
  zairyuFaq: { label: '外務省｜在留届 よくある質問', url: 'https://www.ezairyu.mofa.go.jp/RRnet/faq.html' },
  jpcanada: { label: 'JPカナダ', url: 'https://www.jpcanada.com/' },
  torontoSafety: { label: '在トロント日本国総領事館｜オンタリオ生活安全情報（にせ家主に注意）', url: 'https://www.toronto.ca.emb-japan.go.jp/itpr_ja/b_000069.html' },
} satisfies Record<string, Source>;

export const SECTIONS: ChecklistSection[] = [
  {
    id: 'before',
    title: 'カナダに行く前に絶対やること',
    items: items([
      {
        id: 'entry-flight',
        label: '2027年5月27日までに入国する',
        how: [
          'POEレター（入国審査で見せる許可通知）には期限があり、それまでにカナダに入国して Work Permit を受け取る必要がある。このPOEレターの期限は2027年5月27日。',
          '行きの便は、この日より前にカナダに着く便を取る。4月1日に出発するなら問題ないが、日付を変えるときはこの日を基準にする。',
          '乗り継ぎの遅れや欠航で到着がずれることもあるので、期限ぎりぎりの日程にしない。',
          '入国審査では、カナダを出る航空券か、それを買えるだけのお金を見せる。往復で買えば、帰りの便の控えでこの条件を満たせる。',
          '購入したら、eチケットの控えを保存し、印刷もしておく。',
        ],
        links: [L.poe, L.arrival],
      },
      {
        id: 'entry-passport',
        label: 'パスポートが滞在全期間有効か確認する',
        how: [
          'Work Permit は、パスポートの有効期限より後の日付では出ない。パスポートの期限が早いと、その日で Work Permit も切れる。',
          'パスポートの有効期限が、滞在の終わり（2028年3月ごろ）より後か確認する。',
          '足りない場合は、出発前に日本でパスポートを新しくしてから入国する。',
          'POEレターを受け取った後にパスポートを新しくしたときは、古いパスポートのコピーと新しいパスポートを持って行き、入国審査で新しいパスポートになったことを伝える。飛行機に乗るのに必要な eTA が新しいパスポートで有効かも確認する。',
          '滞在中にパスポートを新しくしても、Work Permit の期限は自動では延びない。',
        ],
        links: [L.newPassport, L.passportWp, L.arrival],
      },
      {
        id: 'entry-insurance',
        label: '滞在全期間分の保険に入る',
        how: [
          '医療・入院・本国送還（repatriation）の3つをカバーしている保険を選ぶ。',
          '保険期間を入国日から滞在の終わり（約1年）までにする。期間が短いと Work Permit も保険の終了日までになり、後からその理由で延長することはできない。',
          '州の医療保険カードだけでは条件を満たさない。保険がないと入国を断られることがある。',
          '歯の治療・持病・常用薬が補償されるかも確認する（対象外の保険が多い）。',
          '英文の保険証券（加入証明）を受け取り、印刷して手荷物に入れる。スマホにも保存する。',
        ],
        links: [L.arrival],
      },
      {
        id: 'entry-statement',
        label: '資金証明を用意する',
        how: [
          '最初の3か月分の生活費として、CAN$2,500 相当以上が入った口座の英文残高証明が必要。',
          '出発日の1週間以内に発行されたものに限られる。4月1日出発なら3月25日以降に発行してもらう。',
          'CAN$10,000 相当以上の現金などを持って入国する場合は、入国時に申告する。しないと罰金などの対象になる。',
        ],
        steps: [
          { id: 'entry-statement-ask', label: '英文残高証明の出し方と日数を銀行に確認する', detail: '発行に日数がかかる銀行もあるので、早めに聞いておく。' },
          { id: 'entry-statement-issue', label: '3月25日以降に英文残高証明を発行してもらう', detail: '出発日の1週間以内に発行されたものでないと使えない。' },
          {
            id: 'entry-return',
            label: '帰りの航空券か、それを買えるお金を示せるようにする',
            detail: '往復で買ったなら帰りの便の控え。片道なら、そのぶんのお金もあることを残高証明で示せるようにする。',
          },
        ],
        links: [L.arrival],
      },
      {
        id: 'dep-carry',
        label: '入国書類を紙とオフラインの両方で持つ',
        how: [
          '入国審査で見せるので、預け荷物に入れず手荷物にまとめる。',
          '紙に印刷したものと、スマホで圏外でも開ける保存（ファイルアプリなど）の両方を用意する。機内や空港では通信できないことがある。',
          'POEレターは電子版を見せることもできるが、印刷も持っておく。',
        ],
        steps: [
          { id: 'carry-passport', label: 'パスポート' },
          { id: 'carry-poe', label: 'POEレター' },
          { id: 'carry-insurance', label: '保険の英文証明' },
          { id: 'carry-funds', label: '資金証明（英文残高証明）' },
          { id: 'carry-application', label: 'Work Permit 申請で出した書類のコピー' },
          { id: 'carry-stay', label: '最初の住居の予約確認' },
          { id: 'carry-ticket', label: '航空券の控え（帰りの便も）' },
        ],
        links: [L.arrival, L.poeWhat],
      },
      {
        id: 'entry-arrival',
        label: 'トロント到着直後の住居と移動手段を決める',
        how: [
          '到着した日に住所がないと、入国審査でも、銀行口座など生活の手続きでも困る。最初の数日〜数週間だけでも確保する。',
          'その後の部屋は、着いてから内覧して決める。JPカナダのトロントの掲示板なども使える。契約前にお金を振り込まない。内覧の前にデポジットを求められたら詐欺を疑う。パスポートの画像は送らない。',
        ],
        steps: [
          {
            id: 'entry-stay',
            label: '最初の宿を予約する',
            detail: '住所と予約確認を控える。入国審査で滞在先を聞かれても答えられ、銀行口座を作るときの最初の住所にもなる。',
          },
          {
            id: 'entry-route',
            label: '空港から宿までの行き方を決める',
            detail: 'トロント・ピアソン空港からダウンタウンのユニオン駅までは UP Express で約25分、15分ごとに出ている。夜遅く着く便なら、最終の時刻やタクシーも含めて決めておく。',
          },
        ],
        links: [L.upExpress, L.jpcanada, L.torontoSafety],
      },
      {
        id: 'jp-procedures',
        label: '日本側の手続きを休職結果に合わせて確定する',
        how: [
          '休職か退職かで、健康保険・年金・税金の手続きが変わる。結果が出たら、上の項目を順に決めていく。',
          'マイナンバーカード・国民健康保険・国民年金の手続きは、国外転出届を出す日に市区町村の窓口でまとめてできる。',
        ],
        steps: [
          { id: 'jp-leave', label: '休職か退職かを確定する', detail: '休職なら、休職の期間・復職の時期・休職中の社会保険料の払い方を会社に確認する。' },
          {
            id: 'city-move-out',
            label: '国外転出届',
            detail: '1年以上海外に住むので、住んでいる市区町村に出す。いつから受け付けるかは市区町村によって違うので先に確認する。持ち物の例：本人確認書類、マイナンバーカード。',
          },
          {
            id: 'city-pension',
            label: '年金',
            detail: '休職：会社の厚生年金に入ったままか、保険料をどう払うかを会社に確認する。退職：海外に住む間は国民年金が強制加入ではなくなる。日本国籍なら任意加入でき、するなら出国前に市区町村の窓口で申し出る。',
          },
          {
            id: 'city-nhi',
            label: '健康保険',
            detail: '休職：会社の健康保険が続くか、保険料の払い方を会社に確認する。退職：会社の保険は退職日の翌日から使えない。出国日まで日があくなら、国民健康保険か任意継続（退職日の翌日から20日以内に申し込み）に入る。国民健康保険は転出届を出すときに抜ける。',
          },
          {
            id: 'tax-resident',
            label: '住民税（退職するなら所得税も）',
            detail: '2027年度の住民税は、年の途中で出国しても全額かかる。出国前にまとめて払うか、納税管理人（家族など）を届け出る。退職した場合、1月からの給与は年末調整されないので、出国前に準確定申告をするか、納税管理人を届け出る。',
          },
          {
            id: 'jp-mail',
            label: '郵便',
            detail: '郵便局の転送は日本国内だけで、海外へは送ってもらえない。転居届で実家など日本の住所に1年間転送するか、家族に受け取りを頼む。',
          },
          {
            id: 'jp-bank',
            label: '銀行',
            detail: '海外に住むことを伝えて、口座をそのまま使えるか、必要な届出、ネットバンキングとSMS認証が海外で使えるかを確認する。',
          },
          {
            id: 'jp-phone',
            label: '携帯',
            detail: '日本の番号を残すか決める。銀行やカードのSMS認証に日本の番号が要ることがあるので、解約するなら先に認証の連絡先を変える。',
          },
          {
            id: 'city-mynumber',
            label: 'マイナンバーカード',
            detail: '転出届と同時に「国外継続利用」を申請する。しないと出国予定日にカードが失効する。',
          },
        ],
        links: [L.moveOut, L.myNumber, L.nhi, L.kenpoNinkei, L.pension, L.pensionPdf, L.residentTax, L.residentTaxAbroad, L.ntaLeaflet, L.ntaDeparture, L.postAbroad],
      },
      {
        id: 'after-zairyu',
        label: '在留届を出す',
        how: [
          '3か月以上外国に住む日本人は、住所を管轄する大使館・総領事館に在留届を出す（旅券法で義務）。',
          '外務省の ORRネットでオンライン提出できる。日本から引っ越す場合は、現地に着く90日前から出せる（4月1日に着くなら2027年1月1日ごろから）。',
          '入力するもの：氏名、生年月日、パスポート情報、メールアドレス、住所と電話番号、職業、滞在期間、緊急連絡先。入力したメールアドレスがログイン ID になる。',
          '着いて住所と電話番号が決まったら、ORRネットで更新する（「着いたあと」の項目）。',
        ],
        links: [L.zairyu, L.zairyuFaq],
      },
    ]),
  },
  {
    id: 'almost',
    title: 'ほぼ必須',
    items: items([
      {
        id: 'health-check',
        label: '歯科・耳鼻科・常用薬を確認する',
        how: [
          'カナダの医療費は高く、州の医療保険にもすぐには入れない。治せるものは日本にいるうちに済ませる。',
          '入る海外保険で、歯の治療・持病・常用薬が補償されるかも確認する。',
        ],
        steps: [
          { id: 'health-dental', label: '歯科', detail: '検診を受け、治療中の歯は出発前に終わらせる。歯の治療は海外保険の対象外のことが多い。' },
          { id: 'health-ent', label: '耳鼻科', detail: '今の状態を診てもらう。カナダで受診するときに見せられるよう、必要なら英文の診断書や検査結果をもらう。' },
          {
            id: 'health-meds',
            label: '常用薬',
            detail: '持ち込めるのは90日分（1回の治療分の方が少なければそちら）まで。薬局の袋か元の箱のまま持つ。それより長く飲む分は、カナダで医師に処方してもらう。痛み止めやADHDの薬など、規制薬物にあたる成分を含む薬は別のルールで、持ち込める量がもっと少ない。薬の名前（一般名）と飲む量を英語で書いたものを、医師か薬局に頼んでおく。',
          },
        ],
        links: [L.hcPersonal, L.hcControlled],
      },
      {
        id: 'phrase-hearing',
        label: '「聴き取りにくいので、文字で確認させてください」を英語で用意する',
        how: [
          '入国審査・銀行・家探し・職場で最初に伝えると、書いてもらったり、ゆっくり話してもらったりしやすい。',
          'フレーズはタップすると大きく表示されるので、画面をそのまま相手に見せられる。画面右上の吹き出しボタンから、いつでもここを開ける。',
        ],
        phrases: [
          { en: "I'm hard of hearing. Could we confirm this in writing, please?", ja: '聴き取りにくいので、文字で確認させてください。' },
          { en: 'Could you write it down, or type it on my phone?', ja: '紙に書くか、私のスマホに打ってもらえますか？' },
          { en: 'Could you face me and speak a little more slowly?', ja: 'こちらを向いて、少しゆっくり話してもらえますか？' },
          { en: 'Could you contact me by email or text instead of calling?', ja: '電話ではなく、メールかテキストで連絡してもらえますか？' },
        ],
      },
    ]),
  },
  {
    id: 'after',
    title: '着いたあとに絶対やること',
    items: items([
      {
        id: 'dep-wp',
        label: '空港で就労許可をその場で確認する',
        how: [
          '入国審査で Work Permit が発行されたら、空港を出る前に上の内容を確認する。',
          '間違いがあれば、その場で係官に伝える。',
          '聴き取りにくいときは、最初にフレーズを見せて、質問を書いてもらう。',
        ],
        steps: [
          { id: 'wp-name', label: '名前のつづり・生年月日' },
          { id: 'wp-passport', label: 'パスポート番号' },
          { id: 'wp-expiry', label: '有効期限（Valid until）', detail: '保険やパスポートの期限で短くなっていないか。' },
          { id: 'wp-open', label: '雇用主が Open、勤務地が Unknown になっているか' },
          {
            id: 'wp-conditions',
            label: '就労の制限',
            detail: '健康診断を受けていないと、医療・保育・学校などで働けない条件が付く。働きたい仕事に影響しないか確認する。',
          },
        ],
        links: [L.arrival],
      },
      {
        id: 'after-sin',
        label: 'SINを申請する',
        how: [
          'カナダで働くには SIN（社会保険番号）が必要。到着したらできるだけ早く申し込む。',
          'オンライン、Service Canada の窓口、郵送のどれかで申請する。必要なもの：Work Permit とパスポート。IRCC からのメールは書類として使えない。',
          '申請すれば、番号が届く前から働き始められる。',
          'SIN は雇用主など、必要な相手にだけ伝える。ほかで聞かれたら、何に使うのか・法律で必要なのかを確認する。',
        ],
        links: [L.sin, L.sinApply, L.sinProtect],
      },
      {
        id: 'after-setup',
        label: '銀行口座、現地電話番号、住所証明を整える',
        how: ['仕事・家探し・各種手続きの土台になる。着いたら最初の1〜2週間でそろえる。'],
        steps: [
          {
            id: 'after-bank',
            label: '銀行口座',
            detail: '身分証明書は原本が必要（コピーは不可）。名前と住所がわかる書類と、名前と生年月日がわかる書類の2つを持って行く。仕事が決まっていなくても、入金するお金がなくても作れる。',
          },
          {
            id: 'after-phone',
            label: '現地の電話番号',
            detail: 'SIMかeSIMで現地の番号を持つ。仕事や家探しの連絡、銀行のSMS認証に使う。日本で使っているスマホがSIMロック解除済みか、出発前に確認しておく。',
          },
          {
            id: 'after-address',
            label: '住所証明',
            detail: '賃貸契約書や銀行の明細など、名前と今の住所が書かれた書類。州の医療保険の申し込みなどで求められる。住所が変わったら取り直す。',
          },
        ],
        links: [L.bank],
      },
      {
        id: 'after-health',
        label: '保険の使い方を確認する',
        how: [
          '具合が悪くなってから調べると間に合わないので、着いたらすぐ確認しておく。',
          '州の医療保険に入れても、日本で入った保険は滞在の終わりまで切らさない（Work Permit の条件でもある）。',
        ],
        steps: [
          { id: 'ins-contact', label: '緊急時の連絡先', detail: '保険会社の24時間の連絡先と証券番号を、スマホと紙の両方に控える。' },
          {
            id: 'ins-clinic',
            label: '病院で見せるもの・行ける病院',
            detail: '保険証券とパスポートを見せる。キャッシュレスで受診できる病院がトロントにあるか、立て替えたときの請求方法と期限も確認する。',
          },
          {
            id: 'ins-province',
            label: '州の医療保険の条件',
            detail: 'オンタリオ州（OHIP）は今は待機期間がないが、オンタリオの雇用主のもとでフルタイムで6か月以上働くことなどが条件。BC州（MSP）はワーホリでも条件を満たせば対象だが、住み始めた月の残り＋2か月の待機期間がある。',
          },
        ],
        links: [L.ohip, L.bcWh, L.bcWait, L.health],
      },
      {
        id: 'after-zairyu-update',
        label: '在留届を現地住所・電話番号に更新する',
        how: ['日本に帰るときも、ORRネットで「帰国・転出届」を出す。'],
        steps: [
          {
            id: 'zairyu-update',
            label: '住所と電話番号を登録する',
            detail: '決まったら ORRネットにログインして変更届を出す。同じ総領事館の管轄の中で引っ越したときも変更届。',
          },
          {
            id: 'zairyu-move',
            label: 'バンクーバーへ移るとき',
            detail: 'トロント（オンタリオ州）とバンクーバー（BC州）は管轄の総領事館が違う。ORRネットで今の在留届の「帰国・転出届」を出してから、バンクーバーの住所で在留届を出し直す。',
          },
        ],
        links: [L.zairyu, L.zairyuFaq],
      },
      {
        id: 'stay-manage',
        label: '就労許可の期限と税務書類を管理する',
        how: ['期限が切れたまま働いたり、滞在したりしない。'],
        steps: [
          { id: 'stay-wp-date', label: 'Work Permit の期限を控える', detail: 'カレンダーとこのアプリのメモに入れる。期限が切れたら働けない。' },
          {
            id: 'stay-docs',
            label: '契約条件・給与明細・T4 を保管する',
            detail: 'T4 は1年分の給与と天引きの証明で、翌年2月末までに雇用主から届く。確定申告に使う。',
          },
          {
            id: 'stay-tax',
            label: 'カナダの確定申告（2027年分）',
            detail: '期限は2028年4月30日（土日にあたるときは翌営業日）。NETFILE 対応のソフト（無料のものもある）か紙で申告する。SIN が必要。',
          },
          {
            id: 'stay-wp-end',
            label: '帰国か滞在延長かを決める',
            detail: 'IEC の Work Permit は国ごとの上限を超えて延長できない。すぐ帰国できない場合は、期限が切れる前にビジターとして滞在延長を申請する。',
          },
        ],
        links: [L.startWorking, L.craT4, L.craNewcomers, L.craDates, L.extendStay],
      },
    ]),
  },
];

export const ALL_ITEMS: { sectionId: string; sectionTitle: string; item: ChecklistItem }[] = SECTIONS.flatMap((s) =>
  s.items.map((item) => ({ sectionId: s.id, sectionTitle: s.title, item })),
);

export const DEFAULT_CHECKED: Record<string, boolean> = Object.fromEntries(
  ALL_ITEMS.map(({ item }) => [item.id, item.defaultChecked]),
);

/** 以前の版にあり、今の一覧からは外した項目。書いたメモが残っていれば「結果メモ」に出す */
export const LEGACY_LABELS: Record<string, string> = {
  'tax-resign': '退職手続きと源泉徴収票の受け取り',
  'tax-income': '所得税の精算（準確定申告か納税管理人）',
  'after-jpcanada': 'JPカナダを活用する',
  'stay-work': '仕事を始めるときの確認',
};

/** 日付の差（日数）。当日は0、過ぎると負の値 */
function daysBetween(today: Date, iso: string): number {
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const d = new Date(`${iso}T00:00:00Z`).getTime();
  return Math.round((d - t) / 86_400_000);
}

/** 出発日までの残り日数（当日は0、出発後は負の値） */
export function daysUntilDeparture(today: Date): number {
  return daysBetween(today, DEPARTURE_DATE);
}
