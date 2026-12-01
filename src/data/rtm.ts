import { TeamId } from '../types/auction';

/**
 * Previous IPL franchise mapping for Right to Match (RTM) eligibility.
 * Also provides dynamic spotlight tint colors & set labels.
 */
const PLAYER_PREVIOUS_FRANCHISE: Record<string, TeamId> = {
  // Mumbai Indians
  'rohit sharma': 'MI',
  'jasprit bumrah': 'MI',
  'suryakumar yadav': 'MI',
  'hardik pandya': 'MI',
  'tilak varma': 'MI',
  'naman dhir': 'MI',
  'trent boult': 'MI',
  'tim david': 'MI',
  'kieron pollard': 'MI',
  'sachin tendulkar': 'MI',
  'lasith malinga': 'MI',
  'nehal wadhera': 'MI',

  // Chennai Super Kings
  'ms dhoni': 'CSK',
  'ravindra jadeja': 'CSK',
  'ruturaj gaikwad': 'CSK',
  'shivam dube': 'CSK',
  'deepak chahar': 'CSK',
  'matheesha pathirana': 'CSK',
  'devon conway': 'CSK',
  'ravichandran ashwin': 'CSK',
  'suresh raina': 'CSK',
  'dwayne bravo': 'CSK',
  'shane watson': 'CSK',
  'tushar deshpande': 'CSK',

  // Royal Challengers Bengaluru
  'virat kohli': 'RCB',
  'mohammed siraj': 'RCB',
  'rajat patidar': 'RCB',
  'glenn maxwell': 'RCB',
  'faf du plessis': 'RCB',
  'yash dayal': 'RCB',
  'ab de villiers': 'RCB',
  'chris gayle': 'RCB',
  'dinesh karthik': 'RCB',
  'anil kumble': 'RCB',
  'lockie ferguson': 'RCB',

  // Sunrisers Hyderabad
  'pat cummins': 'SRH',
  'heinrich klaasen': 'SRH',
  'abhishek sharma': 'SRH',
  'travis head': 'SRH',
  'bhuvneshwar kumar': 'SRH',
  'nitish kumar reddy': 'SRH',
  't natarajan': 'SRH',
  'david warner': 'SRH',
  'ishan kishan': 'SRH',
  'shahbaz ahmed': 'SRH',

  // Gujarat Titans
  'shubman gill': 'GT',
  'rashid khan': 'GT',
  'mohammed shami': 'GT',
  'sai sudharsan': 'GT',
  'david miller': 'GT',
  'jos buttler': 'GT',
  'r sai kishore': 'GT',
  'prasidh krishna': 'GT',
  'rahul tewatia': 'GT',

  // Kolkata Knight Riders
  'andre russell': 'KKR',
  'sunil narine': 'KKR',
  'rinku singh': 'KKR',
  'varun chakaravarthy': 'KKR',
  'venkatesh iyer': 'KKR',
  'mitchell starc': 'KKR',
  'harshit rana': 'KKR',
  'gautam gambhir': 'KKR',
  'ajinkya rahane': 'KKR',
  'vaibhav arora': 'KKR',

  // Lucknow Super Giants
  'rishabh pant': 'LSG',
  'nicholas pooran': 'LSG',
  'ayush badoni': 'LSG',
  'mayank yadav': 'LSG',
  'ravi bishnoi': 'LSG',
  'avesh khan': 'LSG',
  'aiden markram': 'LSG',
  'mitchell marsh': 'LSG',
  'marcus stoinis': 'LSG',

  // Delhi Capitals
  'kl rahul': 'DC',
  'axar patel': 'DC',
  'kuldeep yadav': 'DC',
  'tristan stubbs': 'DC',
  'jake fraser-mcgurk': 'DC',
  'virender sehwag': 'DC',
  'shikhar dhawan': 'DC',
  'prithvi shaw': 'DC',
  'zaheer khan': 'DC',
  'abishek porel': 'DC',
  'anrich nortje': 'DC',

  // Rajasthan Royals
  'sanju samson': 'RR',
  'yashasvi jaiswal': 'RR',
  'riyan parag': 'RR',
  'dhruv jurel': 'RR',
  'shimron hetmyer': 'RR',
  'sandeep sharma': 'RR',
  'jofra archer': 'RR',
  'wanindu hasaranga': 'RR',
  'yuzvendra chahal': 'RR',
  'vaibhav suryavanshi': 'RR',

  // Punjab Kings
  'shreyas iyer': 'PBKS',
  'arshdeep singh': 'PBKS',
  'shashank singh': 'PBKS',
  'prabhsimran singh': 'PBKS',
  'marco jansen': 'PBKS',
  'sam curran': 'PBKS',
  'harpreet brar': 'PBKS',
  'liam livingstone': 'PBKS',
  'yuvraj singh': 'PBKS',
};

export function getPlayerPreviousTeam(playerName?: string | null): TeamId | undefined {
  if (!playerName) return undefined;
  return PLAYER_PREVIOUS_FRANCHISE[playerName.trim().toLowerCase()];
}

export function getTeamSpotlightColor(teamId?: TeamId | null): string {
  switch (teamId) {
    case 'CSK':
      return '#FCCA06';
    case 'MI':
      return '#004BA0';
    case 'RCB':
      return '#D11D26';
    case 'SRH':
      return '#F26522';
    case 'GT':
      return '#38BDF8';
    case 'KKR':
      return '#7C3AED';
    case 'LSG':
      return '#0057E2';
    case 'DC':
      return '#17449B';
    case 'RR':
      return '#EA1A85';
    case 'PBKS':
      return '#DD1F2D';
    default:
      return '#F59E0B';
  }
}

export function getAuctionSetLabel(role?: string, isAccelerated?: boolean): string {
  if (isAccelerated) {
    return 'Accelerated Set · Reserve Pool';
  }
  switch (role) {
    case 'BATSMAN':
      return 'Set 1 · Specialist Batters';
    case 'WICKETKEEPER':
      return 'Set 2 · Wicketkeeper-Batters';
    case 'ALL_ROUNDER':
      return 'Set 3 · All-Rounders';
    case 'FAST_BOWLER':
      return 'Set 4 · Strike Fast Bowlers';
    case 'SPIN_BOWLER':
      return 'Set 5 · Spin Attack';
    default:
      return 'Live Auction Lot';
  }
}
