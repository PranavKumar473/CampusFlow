# Graph Report - .  (2026-06-28)

## Corpus Check
- 94 files · ~64,466 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 67 nodes · 8 edges · 61 communities (1 shown, 60 thin omitted)
- Extraction: 62% EXTRACTED · 38% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Mobile API Stack|Mobile API Stack]]
- [[_COMMUNITY_ERP Product Concept|ERP Product Concept]]
- [[_COMMUNITY_Web Brand Entry|Web Brand Entry]]
- [[_COMMUNITY_Expo Versioning|Expo Versioning]]
- [[_COMMUNITY_CourseManagement|CourseManagement]]
- [[_COMMUNITY_Dashboard|Dashboard]]
- [[_COMMUNITY_NoticeBoard|NoticeBoard]]
- [[_COMMUNITY_Reports|Reports]]
- [[_COMMUNITY_StudentManagement|StudentManagement]]
- [[_COMMUNITY_TeacherManagement|TeacherManagement]]
- [[_COMMUNITY_TabLayout|TabLayout]]
- [[_COMMUNITY_ForgotPassword|ForgotPassword]]
- [[_COMMUNITY_Login|Login]]
- [[_COMMUNITY_ResetPassword|ResetPassword]]
- [[_COMMUNITY_AnimatedIcon|AnimatedIcon]]
- [[_COMMUNITY_AnimatedSplashOverlay|AnimatedSplashOverlay]]
- [[_COMMUNITY_AnimatedIcon|AnimatedIcon]]
- [[_COMMUNITY_AnimatedSplashOverlay|AnimatedSplashOverlay]]
- [[_COMMUNITY_ExternalLink|ExternalLink]]
- [[_COMMUNITY_HintRow|HintRow]]
- [[_COMMUNITY_Logo|Logo]]
- [[_COMMUNITY_NotificationPanel|NotificationPanel]]
- [[_COMMUNITY_Skeleton|Skeleton]]
- [[_COMMUNITY_SkeletonCardGrid|SkeletonCardGrid]]
- [[_COMMUNITY_SkeletonChart|SkeletonChart]]
- [[_COMMUNITY_SkeletonList|SkeletonList]]
- [[_COMMUNITY_SkeletonTable|SkeletonTable]]
- [[_COMMUNITY_ThemedText|ThemedText]]
- [[_COMMUNITY_ThemedTextProps|ThemedTextProps]]
- [[_COMMUNITY_ThemedView|ThemedView]]
- [[_COMMUNITY_ThemedViewProps|ThemedViewProps]]
- [[_COMMUNITY_WebBadge|WebBadge]]
- [[_COMMUNITY_ThemeColor|ThemeColor]]
- [[_COMMUNITY_useColorScheme|useColorScheme]]
- [[_COMMUNITY_useTheme|useTheme]]
- [[_COMMUNITY_DashboardLayout|DashboardLayout]]
- [[_COMMUNITY_authenticate|authenticate]]
- [[_COMMUNITY_authorize|authorize]]
- [[_COMMUNITY_ApiError|ApiError]]
- [[_COMMUNITY_globalErrorHandler|globalErrorHandler]]
- [[_COMMUNITY_requestLogger|requestLogger]]
- [[_COMMUNITY_csrfProtection|csrfProtection]]
- [[_COMMUNITY_xssSanitizer|xssSanitizer]]
- [[_COMMUNITY_createNotification|createNotification]]
- [[_COMMUNITY_ParentDashboard|ParentDashboard]]
- [[_COMMUNITY_AppRoutes|AppRoutes]]
- [[_COMMUNITY_Discussions|Discussions]]
- [[_COMMUNITY_Assignments|Assignments]]
- [[_COMMUNITY_Attendance|Attendance]]
- [[_COMMUNITY_StudentDashboard|StudentDashboard]]
- [[_COMMUNITY_Fees|Fees]]
- [[_COMMUNITY_Placements|Placements]]
- [[_COMMUNITY_Timetable|Timetable]]
- [[_COMMUNITY_Assignments|Assignments]]
- [[_COMMUNITY_AttendanceMark|AttendanceMark]]
- [[_COMMUNITY_AttendanceQR|AttendanceQR]]
- [[_COMMUNITY_TeacherDashboard|TeacherDashboard]]
- [[_COMMUNITY_Marks|Marks]]
- [[_COMMUNITY_sendEmail|sendEmail]]
- [[_COMMUNITY_generateAIContent|generateAIContent]]
- [[_COMMUNITY_sendPushNotification|sendPushNotification]]

## God Nodes (most connected - your core abstractions)
1. `CampusFlow Mobile Application` - 5 edges
2. `CampusFlow ERP Ecosystem` - 2 edges
3. `Expo SDK 56` - 2 edges
4. `Expo Router` - 1 edges
5. `Backend REST APIs` - 1 edges
6. `API-First Architecture Integration` - 1 edges
7. `CampusFlow Web App` - 1 edges
8. `AI-Powered Student ERP` - 1 edges
9. `Expo Docs v56.0.0` - 1 edges
10. `Graduation Cap Icon` - 1 edges

## Surprising Connections (you probably didn't know these)
- `AI-Powered Student ERP` --semantically_similar_to--> `CampusFlow ERP Ecosystem`  [INFERRED] [semantically similar]
  client/index.html → mobile/README.md
- `CampusFlow Web App` --references--> `Graduation Cap Icon`  [INFERRED]
  client/index.html → client/public/favicon.svg
- `Expo SDK 56` --semantically_similar_to--> `Expo Docs v56.0.0`  [INFERRED] [semantically similar]
  mobile/README.md → mobile/AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Shared Backend ERP Experience** — client_index_ai_powered_student_erp, mobile_readme_backend_rest_apis, mobile_readme_api_first_architecture, mobile_readme_campusflow_erp_ecosystem [INFERRED 0.85]

## Communities (61 total, 60 thin omitted)

### Community 0 - "Mobile API Stack"
Cohesion: 0.50
Nodes (4): API-First Architecture Integration, Backend REST APIs, Expo Router, CampusFlow Mobile Application

## Knowledge Gaps
- **64 isolated node(s):** `Logo`, `NotificationPanel`, `Skeleton`, `SkeletonCardGrid`, `SkeletonTable` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **60 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CampusFlow Mobile Application` connect `Mobile API Stack` to `ERP Product Concept`, `Expo Versioning`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `CampusFlow ERP Ecosystem` connect `ERP Product Concept` to `Mobile API Stack`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Expo SDK 56` connect `Expo Versioning` to `Mobile API Stack`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **What connects `Logo`, `NotificationPanel`, `Skeleton` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._