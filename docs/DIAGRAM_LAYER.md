# Diagram Editor - State and Persistence

[Česká verze](DIAGRAM_LAYER_CS.md)

A diagram shows a selection of concepts from a vocabulary. Dragging a node changes its layout. Changing a relationship can also stage a structural edit for the vocabulary. **Save** persists the layout and staged edits. **Materialize** first saves, then asks the backend to apply the staged edits to the vocabulary.

## Opening a diagram

The [page](../src/app/dictionary/%5Bslug%5D/diagram/%5Bid%5D/page.tsx) passes the vocabulary slug and diagram ID to [DictionaryDiagramWrapper](../src/components/dictionaryDiagram/DictionaryDiagramWrapper.tsx). The wrapper fetches diagram and vocabulary detail, collects unique references to read-only foreign concepts and resolves their vocabulary names. Editing is available to the owner and administrators after user data loads.

[Initialization](../src/components/dictionaryDiagram/hooks/useDiagramInitialization.ts) waits for fresh responses and runs once per `slug:id`. An early initialization from a stale query can hide a property just created on another screen.

| Server state                                  | Canvas behavior                                                                          |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Version zero, no nodes or edges               | Construct the initial canvas from vocabulary concepts. Run Dagre after node measurement. |
| Any stored node or edge, or a nonzero version | Restore the saved layout. A saved empty diagram stays empty.                             |
| Missing diagram or vocabulary payload         | Show the error state and offer a retry.                                                  |

A link ending in `#concept=<URL-encoded IRI>` requests focus on that concept. If a node is missing, compare the vocabulary detail, diagram membership and foreign concept response separately.

## Working state

[DiagramBuilder](../src/components/dictionaryDiagram/components/DiagramBuilder/DiagramBuilder.tsx) creates the React Flow context. [DiagramCanvas](../src/components/dictionaryDiagram/components/DiagramBuilder/DiagramCanvas.tsx) handles interaction, display and PNG/SVG export. [The reducer](../src/components/dictionaryDiagram/model/diagram.ts) owns nodes, edges and pending overlay changes. It applies React Flow changesets to the current arrays. An edge removal uses the old edge to determine which edit to stage.

[History](../src/components/dictionaryDiagram/hooks/withHistory.ts) groups a drag into one undo step. Selection alone does not add a step. History holds up to 100 past states, and initialization or a committed save resets the baseline. The navigation guard checks whether history contains past states. Browser refresh can lose unsaved work.

## Adding properties

Only properties from the current vocabulary can be added to the diagram, and only to local classes. The **Jiné slovníky** tab searches only classes and relationships. By default it sends two parallel requests to `/api/search` with types `CLASS` and `RELATIONSHIP`. Selecting a filter limits requests to that type. On [drop](../src/components/dictionaryDiagram/hooks/useConceptDrop.ts), the editor looks up the property by its exact IRI in the current vocabulary.

Previously saved references to foreign properties remain in `visibleProperties`. Removing a reference leaves the source vocabulary unchanged. The picker cannot add it back.

Diagram detail can flag a foreign property as `stale` because it is absent from the local vocabulary. On load, the editor resolves the IRI through `POST /api/ontology/concepts/resolve`. If lookup fails, the reference stays in the layout. If a successful response omits the IRI, the original stale flag remains in effect.

## Save and materialize

[DictionaryDiagramHeader](../src/components/dictionaryDiagram/DictionaryDiagramHeader.tsx) coordinates both actions. Paths below are relative to `/api/diagram/{ontologySlug}/{diagramId}` on the backend.

| Request                            | Purpose                                                               |
| ---------------------------------- | --------------------------------------------------------------------- |
| `GET /detail`                      | Read the hydrated diagram, version and pending edits.                 |
| `PUT /layout`                      | Submit the version, complete node and edge lists and overlay updates. |
| `POST /materialize`                | Apply saved structural edits to vocabulary concepts.                  |
| `POST /materialize?onConflict=...` | Retry after the user resolves a conflict.                             |

1. An incomplete general relationship (`obecny` without `vztahIri`) blocks saving. Finish the relationship or remove it.
2. Stale items trigger a decision. Removing them filters stale nodes, properties and affected edges. Clearing overlays carry just `conceptIri`. Foreign classes and referenced properties are excluded from those overlays.
3. `buildDiagramLayoutDto` converts canvas IDs to concept identifiers and includes positions, parent IDs, collapsed state, visible/hidden properties and edge bends. Omitted overlays leave existing staged edits untouched. Inspect `version` when debugging concurrent saves.
4. A rejected save stops the sequence. A successful save invalidates the diagram queries and updates local history. Only the materialize action continues to the POST.
5. The [conflict dialog](../src/components/dictionaryDiagram/MaterializationConflictDialog.tsx) offers `ACCEPT_MINE` or `ACCEPT_THEIRS`, with `winnerDiagramId` when selecting a competing diagram. A response can contain conflicts, failed edits or skipped stale items. Inspect the response body even for HTTP 200.

## Regression check

Use a disposable vocabulary. Move a node, undo, redo, save and reopen the same diagram. Verify positions and the empty-history state. Next change a relationship, save and inspect pending edits before materializing. Verify the vocabulary after materialization and check that failed saves never produce a follow-up POST. For export, compare full-diagram and viewport output after zooming, including edge labels and arrowheads.

The backend repository describes the persistence contract in `docs/DIAGRAM_LAYER.md` and `docs/DIAGRAM_LAYER_API.md`.
