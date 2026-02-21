import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FieldHint } from '../components/FieldHint';
import { TooltipButton } from '../components/TooltipButton';
import { useAppState } from '../state/AppStateContext';

export const CreateProjectPage = () => {
  const { createProject } = useAppState();
  const [name, setName] = useState('');
  const [goalText, setGoalText] = useState('');
  const navigate = useNavigate();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    createProject({ name, goalText });
    navigate('/');
  };

  return (
    <section data-testid="create-project-page">
      <h1>Create Project</h1>
      <form className="card create-card" data-testid="create-project" onSubmit={submit}>
        <input
          placeholder="Project name (required)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          data-testid="project-name-input"
          title="Provide a project name. This is required."
          required
        />
        <FieldHint>Hint: A project name is required and should describe a stable focus area.</FieldHint>

        <textarea
          placeholder="Goal (6-12 months)"
          value={goalText}
          onChange={(e) => setGoalText(e.target.value)}
          data-testid="project-goal-input"
          title="Describe a directional 6-12 month goal"
        />
        <FieldHint>Hint: Example: “Finish a 30k-word draft and send 30 queries by December.”</FieldHint>

        <div className="action-row">
          <TooltipButton
            type="submit"
            data-testid="create-project-btn"
            tooltip="Create a new project and return to dashboard. Project name is required."
            disabled={!name.trim()}
          >
            Create Project
          </TooltipButton>
          <TooltipButton
            type="button"
            data-testid="cancel-create-project-btn"
            tooltip="Cancel project creation and return to dashboard."
            onClick={() => navigate('/')}
          >
            Cancel
          </TooltipButton>
        </div>
      </form>
    </section>
  );
};
