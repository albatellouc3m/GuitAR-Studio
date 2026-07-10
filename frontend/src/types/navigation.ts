import type { AnalysisResult, ChordEntry } from './models';

export type ARRouteParams = {
  chords: ChordEntry[];
  songTitle: string;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  Library: undefined;
  Tuner: undefined;
  AnalysisStatus: { analysisId: string; songUrl: string; songTitle?: string; songArtist?: string };
  TabViewer: { analysisId: string; result: AnalysisResult; songUrl?: string; songTitle?: string; songArtist?: string };
  AR: ARRouteParams;
};

export type ExploreStackParamList = {
  Analyzer: undefined;
  AnalysisStatus: { analysisId: string; songUrl: string; songTitle?: string; songArtist?: string };
  TabViewer: { analysisId: string; result: AnalysisResult; songUrl?: string; songTitle?: string; songArtist?: string };
  AR: ARRouteParams;
};

export type LearningStackParamList = {
  LearningPath: undefined;
  Lesson: { lessonSlug: string; levelSlug: string };
  Tuner: undefined;
  TabViewer: { analysisId: string; result: AnalysisResult };
  AR: ARRouteParams;
};

export type MainTabParamList = {
  HomeTab: undefined;
  LearningTab: undefined;
  ExploreTab: undefined;
  ProfileTab: undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  Progress: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};
