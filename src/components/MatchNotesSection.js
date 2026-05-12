import React from 'react';
import { HighlightedDesc } from './SharedUI';
import { CommentaryEditor } from './SessionCommentary';

function MatchNotesSection({
  commentaryMode,
  setCommentaryMode,
  matchDesc,
  setMatchDesc,
  commentary,
  setCommentary,
  players,
  playerTeams,
  substitutionPools = null,
  trackedSubstitutions = [],
  teamMetaBySide = null,
  onOpenKeywords,
  sessionDate = null,
}) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
        <label style={{ color: '#888', fontSize: 12 }}>
          DESCRIBE THE GAME <span style={{ color: '#555', fontWeight: 400 }}>(optional)</span>
        </label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={commentaryMode}
            onChange={(event) => setCommentaryMode(event.target.value)}
            style={{ minWidth: 220, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,215,0,0.28)', borderRadius: 10, padding: '9px 12px', color: '#fff', fontSize: 12, fontWeight: 800 }}
          >
            <option value="description" style={{ color: '#111', background: '#fff' }}>Match notes: Text summary</option>
            <option value="commentary" style={{ color: '#111', background: '#fff' }}>Match notes: Live commentary</option>
          </select>
          {commentaryMode === 'description' && (
            <button
              onClick={() => onOpenKeywords({ kind: 'matchDesc' })}
              style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(255,215,0,0.25)', background: 'rgba(255,215,0,0.09)', color: '#ffd700', cursor: 'pointer', fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              Keywords
            </button>
          )}
        </div>
      </div>

      {commentaryMode === 'description' ? (
        <>
          <textarea
            value={matchDesc}
            onChange={(event) => setMatchDesc(event.target.value)}
            placeholder="e.g. chaotic end to end game, comeback win after slow start, dominant first half then fell apart..."
            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid #333', borderRadius: 10, padding: '10px 14px', color: '#fff', fontSize: 13, lineHeight: 1.6, resize: 'vertical', minHeight: 70, boxSizing: 'border-box', fontFamily: 'sans-serif' }}
          />
          {matchDesc && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#888', lineHeight: 1.6, background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '8px 12px' }}>
              <HighlightedDesc desc={matchDesc} />
            </div>
          )}
        </>
      ) : (
        <>
          <div style={{ marginBottom: 10, fontSize: 11, color: '#666', lineHeight: 1.6 }}>
            Minute-by-minute commentary stays linked to the same keyword system. Event player teams update automatically from the team you assign later in the session.
          </div>
          <CommentaryEditor
            commentary={commentary}
            onChange={setCommentary}
            players={players}
            playerTeams={playerTeams}
            substitutionPools={substitutionPools}
            trackedSubstitutions={trackedSubstitutions}
            teamMetaBySide={teamMetaBySide}
            onKeywordClick={(entryId) => onOpenKeywords({ kind: 'commentary', entryId })}
            sessionDate={sessionDate}
          />
        </>
      )}
    </div>
  );
}

export { MatchNotesSection };
