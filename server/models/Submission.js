import mongoose from 'mongoose';

const agentDesignSchema = new mongoose.Schema(
  {
    role: { type: String, default: '' },
    scenario: { type: String, default: '' },
    objective: { type: String, default: '' },
    instructions: { type: String, default: '' },
    constraints: { type: String, default: '' },
    tools: { type: String, default: '' },
    workflow: { type: String, default: '' },
    modelName: { type: String, default: '' },
    temperature: { type: String, default: '' },
    justification: { type: String, default: '' },
  },
  { _id: false }
);

const answerItemSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    selectedOption: { type: String, default: '' },
    selectedEvidence: { type: [String], default: [] },
    evidenceText: { type: String, default: '' },
    promptText: { type: String, default: '' },
    agentDesign: { type: agentDesignSchema, default: undefined },
    identifiedWeaknesses: { type: String, default: '' },
    optimisedPrompt: { type: String, default: '' },
  },
  { _id: false }
);

const rubricScoreSchema = new mongoose.Schema(
  {
    criterionId: { type: String, required: true },
    criterion: { type: String, default: '' },
    score: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 0 },
  },
  { _id: false }
);

const questionEvaluationSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    autoScore: { type: Number, default: 0 },
    manualScore: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 0 },
    rubricScores: { type: [rubricScoreSchema], default: [] },
    feedback: { type: String, default: '' },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    participantId: { type: String, required: true, index: true },
    level: { type: Number, required: true, enum: [1, 2, 3], index: true },
    answers: { type: [answerItemSchema], default: [] },
    status: { type: String, enum: ['draft', 'submitted'], default: 'draft', index: true },
    evaluationStatus: {
      type: String,
      enum: ['pending', 'auto_evaluated', 'manually_evaluated'],
      default: 'pending',
      index: true,
    },
    objectiveScore: { type: Number, default: 0 },
    manualScore: { type: Number, default: 0 },
    totalScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    questionEvaluations: { type: [questionEvaluationSchema], default: [] },
    startedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    isLateSubmission: { type: Boolean, default: false },
    evaluatedBy: { type: String, default: null },
    evaluatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

submissionSchema.index({ participantId: 1, level: 1 }, { unique: true });

export const SubmissionModel =
  mongoose.models.Submission || mongoose.model('Submission', submissionSchema);
