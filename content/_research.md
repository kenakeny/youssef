# Portfolio content research

## Project sources

Public repository URLs come from the supplied GitHub `repos.json`. Project READMEs and language snapshots are under `content/_sources/github/readmes/`. Local corroboration is listed where it adds context. The local-only entries have their own source table below.

| Project ID | Evidence |
|---|---|
| `zero2synced` | The project README describes the seven phases, stack, and demo. The profile README identifies the Google x Devpost hackathon. Local copy at `C:/Users/user/Desktop/CS/Hackathon/devpostagent`. [Zero2Synced](https://github.com/kenakeny/zero2synced) |
| `learngram` | The README documents ingestion, graph extraction, retrieval, the grounding check, and prompt refinement from reader votes. Local copy at `C:/Users/user/Desktop/CS/aiStudy/learngram`. [LearnGram](https://github.com/kenakeny/learngram) |
| `outperforming` | The README documents the five-day peer-relative target, walk-forward validation, six trained classifiers, and the API and screener. Local copies and handoffs under `C:/Users/user/Desktop/CS/overp` describe the same project. [Overperforming](https://github.com/kenakeny/outperforming) |
| `endless-hour` | The team project moved from its [original organization repository](https://github.com/hehehahaK/Endless-Hour). The public file tree shows six numbered levels, puzzle and portal scenes, and the Chronovar and Coren state machines. Youssef's 46 supplied commit entries document contributions to the shared player controller, checkpoints, input, attacks, scene integration, enemy behavior, and boss work. The local README and Unity manifest corroborate the game format and stack at `C:/Users/user/Desktop/CS/Y2S/GameDev/Gaming/Endless-Hour`. [Endless Hour](https://github.com/kenakeny/Endless-Hour) |
| `visionai` | The project README reports YOLOv8s validation mAP50 of 0.814 and VGG11 validation accuracy of 78.38%, and describes the FastAPI service, Docker setup, and MLflow tracking. The profile README mentions class weighting. Local copies under `C:/Users/user/Desktop/CS/Y2S/Visual` corroborate the serving stack. [VisionAI](https://github.com/kenakeny/VisionAI) |
| `fote` | The project README documents the game systems, five battle formats, and deployment stack. The profile README supplies the usage figures and two-currency economy. The repository snapshot supplies the corrected URL. [Factions of the Elite](https://github.com/kenakeny/Factions-of-The-Elite-Bot) |
| `lumen` | The README covers procedural room generation, gameplay, high-score persistence, and unit tests. Local copy at `C:/Users/user/Desktop/CS/Lumen/Lumen`, with a related prototype at `C:/Users/user/Desktop/CS/panda3d`. [Lumen](https://github.com/kenakeny/Lumen) |
| `nyc-rent` | The README records roughly 102,000 source Airbnb listings and documents Playwright collection and the neighbourhood and borough joins. Local notebooks at `C:/Users/user/Desktop/CS/Y2S/Data science/Project/CleanedProjectbro`. [NYC Rental Analysis](https://github.com/kenakeny/NYC-rent-listings) |
| `cloud-resource-allocation` | The README describes the two objectives, NSGA-II search, and Tkinter/Matplotlib interface. Local copy at `C:/Users/user/Desktop/CS/Y2S/Logic And AI/Project/Group5_Project14_Implementation`. [Cloud and Fog Resource Allocation](https://github.com/kenakeny/Cloud-Resources-Allocation-Using-NSGAII) |
| `oss-sentinel` | The repository metadata and one-line README identify a hackathon project. The language snapshot identifies Python, JavaScript, CSS, and HTML. [OSS Sentinel](https://github.com/kenakeny/OSS-Sentinel) |
| `oatest` | The repository description mentions NeetCode 150, and the README lists 36 problems. The local copy at `C:/Users/user/Desktop/CS/LC practice again/OATest` calls it coding practice. [OATest](https://github.com/kenakeny/OATest) |

The profile uses the supplied full name, public profile README and its local copy at `C:/Users/user/Desktop/CS/profile/kenakeny`, and the Cairo location in `user.json`. Skills draw on the public profile's self-reported stack and learning interests, plus the public project documentation and language snapshots.

## Needs your OK

These entries are supported by local materials and have no matching repository in the supplied public snapshot. Each is included with `featured: false` and `repo_url: null`. Review publication and personal attribution for each.

| Project ID | Local evidence and what to verify |
|---|---|
| `fraud-detection-tabm` | `C:/Users/user/Desktop/CS/ANN` has preprocessing notebooks. `C:/Users/user/Documents/ANN` has the TabM experiments and the threshold notebook reporting 55 detections, 9 false positives, and 0.8232 PR-AUC. Confirm the scope of Youssef's contribution and which experiment represents the team's final result. |
| `iot-sensor-forecasting` | `C:/Users/user/Desktop/CS/IoT`, especially `KENKEN_REVIEW.md` and `kenken (2).ipynb`. The report records CatBoost's lowest one-step RMSE and a separate 60-minute comparison. An earlier analysis used the same test period, and the statistical models still had residual autocorrelation. |

- **Endless Hour**. The commit subjects establish hands-on contributions but leave some encounter and scene ownership ambiguous. Confirm which scenes and boss phases Youssef owned, and whether the public revision includes the latest local Level 5 rework.
- **VisionAI**. The public profile cites 30K+ images and 81% weighted F1 without tying the score to a specific model and split. The project page uses the repository's named detector and validation metric. Confirm Youssef's personal contribution and the context for the profile figures.
- **NYC Rental Analysis and Cloud and Fog Resource Allocation**. The READMEs describe group output. Confirm which parts Youssef implemented personally. The NYC project README identifies Playwright as the scraper.
- **Factions of the Elite**. The 300+ users and roughly 2,000 daily commands are self-reported in the public profile. Confirm the time period and counting method if you add detail.
- **Zero2Synced**. The demo URL is published in the README. Current availability and exact team roles are unverified.
- **LearnGram, Lumen, and Overperforming**. The repositories describe the implementations. Confirm the first-person scope if development was shared. Overperforming's README reports historical presentation metrics, with limits around fund selection and category data.
- **OSS Sentinel**. The snapshot gives no problem statement, role breakdown, or result. Confirm these and the event name before expanding the project card.

The `DiabProject` notebook loads and inspects a CSV. The `ML` notebook begins exploring a loan-default dataset. Neither supplied a developed analysis or model result for a project card. The other `Y2S` items reviewed were course materials or planning artifacts. The `d2l-en` and FinRL folders are upstream reference material, and the Panda3D prototype is represented by Lumen.

## Suggested extra sections

- **Education**. Computer Science at the British University in Egypt, with a publicly listed GPA of 3.89/4.0. Coursework examples include Cloud and Fog Resource Allocation, NYC Rental Analysis, VisionAI, and Endless Hour. The graduation-project research is pending the approval above. [Public profile README](https://github.com/kenakeny/kenakeny)
- **Hackathons**. The public profile identifies Zero2Synced as a Google x Devpost submission. OSS Sentinel is identified as a hackathon project in its repository. The sources give no awards or placements. [Public profile README](https://github.com/kenakeny/kenakeny) · [OSS Sentinel](https://github.com/kenakeny/OSS-Sentinel)
- **Experience**. The public GitHub bio lists former AI engineering work at Sarmad and Andalusia Health and an internship at CIB. Confirm titles, dates, responsibilities, and publishable outcomes with Youssef. [GitHub profile](https://github.com/kenakeny)
- **Game development**. A short breakdown could show shared gameplay code and boss behavior in Endless Hour alongside procedural room generation and camera-relative controls in Lumen. Factions of the Elite adds a live-service game example with a faction economy and competitive events. [Endless Hour](https://github.com/kenakeny/Endless-Hour) · [Lumen](https://github.com/kenakeny/Lumen) · [Factions of the Elite](https://github.com/kenakeny/Factions-of-The-Elite-Bot)
- **Applied ML research**. VisionAI documents task-specific validation metrics, and Overperforming documents purged walk-forward evaluation. With approval, the fraud and sensor studies could add examples of threshold selection and time-series validation. [VisionAI](https://github.com/kenakeny/VisionAI) · [Overperforming](https://github.com/kenakeny/outperforming)

## Backend verification

The requested `.venv\Scripts\python -m pytest -q` command stopped before test collection because access to the virtual environment's Windows Store Python was denied. The full suite ran from `backend/` using the bundled Python 3.12 runtime and the available virtual-environment packages. All 30 tests passed, including the test that loads the real portfolio content. The run emitted one existing Starlette warning about its TestClient's use of httpx.

## Owner decisions (2026-11-24)
- Approved: nyc-rent, cloud-resource-allocation, oss-sentinel, oatest, fraud-detection-tabm, iot-sensor-forecasting.
- Removed: codesec-research, fortyguard-test-kit (not to be published).
