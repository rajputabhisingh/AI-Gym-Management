import { useEffect, useState, useCallback } from 'react'
import Navbar from '../../components/Navbar'
import VoiceRecorder from '../../components/VoiceRecorder'
import client from '../../api/client'

const DIFFICULTIES = ['easy', 'moderate', 'hard', 'failure']
const todayISO = () => new Date().toISOString().slice(0, 10)

export default function EmployeeDashboard() {
  const [workouts, setWorkouts] = useState([])
  const [exercises, setExercises] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    setError('')
    try {
      const [workoutsRes, exercisesRes] = await Promise.all([
        client.get('/workouts', { params: { from_date: todayISO(), to_date: todayISO() } }),
        client.get('/exercises'),
      ])
      setWorkouts(workoutsRes.data)
      setExercises(exercisesRes.data)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not load your dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <div className="app-shell">
      <Navbar />
      <div className="main">
        <div className="grid-2">
          <div className="stack">
            <NewWorkoutCard onCreated={loadData} />
            {workouts[0] && (
              <AddExerciseCard workout={workouts[0]} exercises={exercises} onLogged={loadData} />
            )}
          </div>
          <TodayCard workouts={workouts} loading={loading} error={error} />
        </div>
      </div>
    </div>
  )
}

function NewWorkoutCard({ onCreated }) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await client.post('/workouts', {
        workout_date: todayISO(),
        title: title || null,
        notes: notes || null,
        source: 'manual',
      })
      setTitle('')
      setNotes('')
      onCreated()
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not start workout.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card">
      <div className="section-title">
        <h3>Start today's workout</h3>
      </div>
      <form onSubmit={handleSubmit} className="stack">
        <div className="field">
          <label>Workout title</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Chest + Biceps"
          />
        </div>
        <div className="field">
          <label>Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How the session felt, anything worth remembering…"
          />
        </div>

        <VoiceRecorder onTranscriptReady={(text) => setNotes((prev) => (prev ? prev + ' ' + text : text))} />

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Starting…' : 'Start workout'}
        </button>
        {error && <div className="error-text">{error}</div>}
      </form>
    </div>
  )
}

function AddExerciseCard({ workout, exercises, onLogged }) {
  const [exerciseId, setExerciseId] = useState(exercises[0]?.id || '')
  const [sets, setSets] = useState([{ set_number: 1, weight_kg: '', reps: '', difficulty: 'easy', notes: '' }])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!exerciseId && exercises[0]) setExerciseId(exercises[0].id)
  }, [exercises, exerciseId])

  function updateSet(index, field, value) {
    setSets((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)))
  }

  function addSetRow() {
    setSets((prev) => [
      ...prev,
      { set_number: prev.length + 1, weight_kg: '', reps: '', difficulty: 'easy', notes: '' },
    ])
  }

  function removeSetRow(index) {
    setSets((prev) => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, set_number: i + 1 })))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!exerciseId) return
    setSubmitting(true)
    setError('')
    try {
      await client.post(`/workouts/${workout.id}/exercises`, {
        exercise_id: exerciseId,
        exercise_order: (workout.workout_exercises?.length || 0) + 1,
        sets: sets.map((s) => ({
          set_number: s.set_number,
          weight_kg: s.weight_kg === '' ? null : Number(s.weight_kg),
          reps: s.reps === '' ? null : Number(s.reps),
          difficulty: s.difficulty,
          notes: s.notes || null,
        })),
      })
      setSets([{ set_number: 1, weight_kg: '', reps: '', difficulty: 'easy', notes: '' }])
      onLogged()
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not log exercise.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card">
      <div className="section-title">
        <h3>Log an exercise</h3>
      </div>
      <form onSubmit={handleSubmit} className="stack">
        <div className="field">
          <label>Exercise</label>
          <select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        {sets.map((s, i) => (
          <div className="set-row" key={i}>
            <span className="set-num">Set {s.set_number}</span>
            <input
              className="input"
              type="number"
              step="0.5"
              placeholder="kg"
              value={s.weight_kg}
              onChange={(e) => updateSet(i, 'weight_kg', e.target.value)}
            />
            <input
              className="input"
              type="number"
              placeholder="reps"
              value={s.reps}
              onChange={(e) => updateSet(i, 'reps', e.target.value)}
            />
            <select value={s.difficulty} onChange={(e) => updateSet(i, 'difficulty', e.target.value)}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => removeSetRow(i)}
              disabled={sets.length === 1}
              aria-label="Remove set"
            >
              ✕
            </button>
          </div>
        ))}

        <button type="button" className="btn btn-ghost" onClick={addSetRow}>
          + Add set
        </button>

        <button className="btn" type="submit" disabled={submitting || !exerciseId}>
          {submitting ? 'Saving…' : 'Save exercise'}
        </button>
        {error && <div className="error-text">{error}</div>}
      </form>
    </div>
  )
}

function TodayCard({ workouts, loading, error }) {
  return (
    <div className="card">
      <div className="section-title">
        <h3>Today's log</h3>
      </div>
      {loading && <p className="empty-state">Loading…</p>}
      {error && <div className="error-text">{error}</div>}
      {!loading && workouts.length === 0 && (
        <p className="empty-state">No workout started yet — fill the form to begin.</p>
      )}
      {workouts.map((w) => (
        <div key={w.id} className="workout-item">
          <strong>{w.title || 'Untitled workout'}</strong>
          <div className="meta">{w.workout_date}</div>
          {w.notes && <div className="meta">{w.notes}</div>}

          {w.workout_exercises?.map((we) => (
            <div key={we.id} style={{ marginTop: 10 }}>
              <span className="badge">{we.exercise?.name}</span>
              <div style={{ marginTop: 6 }}>
                {we.sets?.map((s) => (
                  <div key={s.id} className="meta">
                    Set {s.set_number}: {s.weight_kg ?? '—'} kg × {s.reps ?? '—'} reps
                    {s.difficulty ? ` · ${s.difficulty}` : ''}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
