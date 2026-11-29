// FREES 2 shell (F2-2): the space rail and the one top bar. Behind the
// `frees.shell2` flag until F2-10; the dock below stays the body of each space.
import { Button, Group, Menu, SegmentedControl, Text, Tooltip, UnstyledButton } from '@mantine/core'
import {
  IconBooks,
  IconChartLine,
  IconChecks,
  IconChevronDown,
  IconCompass,
  IconHome,
  IconMathFunction,
  IconPencil,
  IconPlayerPlayFilled,
  IconPlayerStopFilled,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconShare,
  IconWaveSine,
} from '@tabler/icons-react'
import { spotlight } from '@mantine/spotlight'
import type { ComponentPropsWithRef } from 'react'
import { CommandMenuItems } from './CommandMenuItems'
import { FILE_MENU, keyLabel, SHELL_SPACES, type Commands, type ShellSpace } from './commands'
import { StatusPill, statusPillFor, type TopBarProps } from './WorkspaceChrome'

const ICONS: Record<string, typeof IconHome> = {
  home: IconHome, model: IconMathFunction, results: IconChartLine, explore: IconCompass, live: IconWaveSine, library: IconBooks, settings: IconSettings,
}

// The rest props carry Menu.Target's ref and handlers onto the button.
function RailItem({ space, active, ...rest }: Readonly<{ space: ShellSpace; active?: boolean } & ComponentPropsWithRef<'button'>>) {
  const Icon = ICONS[space.id]
  return (
    <UnstyledButton {...rest} className="f2-rail-item" data-active={active || undefined} aria-current={active ? 'page' : undefined}>
      <Icon size={20} stroke={1.6} />
      <span>{space.label}</span>
    </UnstyledButton>
  )
}

/** The left rail: a space with a perspective is one click; the others open their menu here. */
export function SpaceRail({ space, onSpace, commands }: Readonly<{ space: string; onSpace: (id: string) => void; commands: Commands }>) {
  const item = (sp: ShellSpace) =>
    sp.perspective ? (
      <RailItem key={sp.id} space={sp} active={sp.id === space} onClick={() => onSpace(sp.id)} />
    ) : (
      <Menu key={sp.id} position="right-start" shadow="md" width={240} withinPortal>
        <Menu.Target>
          <RailItem space={sp} />
        </Menu.Target>
        <Menu.Dropdown>
          {typeof sp.menu[0] !== 'object' && <Menu.Label>{sp.label}</Menu.Label>}
          <CommandMenuItems cmds={commands} entries={sp.menu} />
        </Menu.Dropdown>
      </Menu>
    )
  return (
    <nav aria-label="Spaces" className="f2-rail">
      <div>{SHELL_SPACES.filter((sp) => sp.id !== 'settings').map(item)}</div>
      <div>{SHELL_SPACES.filter((sp) => sp.id === 'settings').map(item)}</div>
    </nav>
  )
}

export type ModelMode = 'equations' | 'diagram' | 'split'
type SpaceBarProps = TopBarProps & {
  space: string
  dirty: boolean
  /** F2-3: the Model space's view, and how to change it. */
  modelMode?: ModelMode
  onModelMode?: (mode: ModelMode) => void
}

/** The top bar: project and save state, the space's menu, search, one status pill, Re-solve and Share. */
export function SpaceBar(props: Readonly<SpaceBarProps>) {
  const { isTable, commands } = props
  const current = SHELL_SPACES.find((sp) => sp.id === props.space)
  const pill = statusPillFor(props)
  const solveBusy = isTable ? props.tableSolving : props.solving
  const solved = isTable ? props.tableResults.length > 0 : props.result !== null
  const target = props.targetLabel ?? 'Model'
  return (
    <Group justify="space-between" wrap="wrap" gap="sm" className="f2-topbar">
      <Group gap="xs" wrap="nowrap">
        <Menu position="bottom-start" shadow="md" width={240}>
          <Menu.Target>
            <Button variant="subtle" color="gray" size="sm" rightSection={<IconChevronDown size={14} />} aria-label={`Project ${props.projectName}.frees`}>
              <Text fw={600} size="sm" truncate maw={220}>{props.projectName}</Text>
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{props.projectName}.frees</Menu.Label>
            <Menu.Item leftSection={<IconPencil size={14} />} onClick={props.onRenameProject}>Rename…</Menu.Item>
            <Menu.Divider />
            <CommandMenuItems cmds={commands} entries={FILE_MENU} />
          </Menu.Dropdown>
        </Menu>
        <Text size="xs" c="dimmed" data-testid="save-state">{props.dirty ? 'Unsaved changes' : 'Saved'}</Text>
        {current?.perspective && (
          <Menu position="bottom-start" shadow="md" width={260}>
            <Menu.Target>
              <Button variant="default" size="xs" rightSection={<IconChevronDown size={12} />}>{current.label}</Button>
            </Menu.Target>
            <Menu.Dropdown>
              <CommandMenuItems cmds={commands} entries={current.menu} />
            </Menu.Dropdown>
          </Menu>
        )}
        {props.space === 'model' && props.modelMode && props.onModelMode && (
          <SegmentedControl
            size="xs"
            aria-label="Model view"
            value={props.modelMode}
            onChange={(v) => props.onModelMode?.(v as ModelMode)}
            data={[{ value: 'equations', label: 'Equations' }, { value: 'diagram', label: 'Diagram' }, { value: 'split', label: 'Side by side' }]}
          />
        )}
      </Group>

      <UnstyledButton onClick={spotlight.open} aria-label="Search or run a command" aria-keyshortcuts="Control+K" className="f2-search" visibleFrom="md">
        <IconSearch size={14} />
        <span>Search or run a command</span>
        <kbd>{keyLabel('Mod')}+K</kbd>
      </UnstyledButton>

      <Group gap="xs" wrap="nowrap">
        <StatusPill pill={pill} hint="" />
        {props.targetLabel && props.targetLabel !== 'Model' && (
          <Text size="xs" c="dimmed" maw={160} truncate="end" data-testid="run-target" title={target}>{target}</Text>
        )}
        <Tooltip label={`Check ${target} (F4)`}>
          <Button variant="subtle" color="gray" size="xs" leftSection={<IconChecks size={14} />} onClick={isTable ? props.onCheckTable : props.onCheck} loading={isTable ? props.tableChecking : props.checking}>
            Check
          </Button>
        </Tooltip>
        {(props.runBusy ?? solveBusy) && props.onStop ? (
          // The engine's progress rides on Stop while a solve runs.
          <Button variant="light" color="red" size="xs" leftSection={<IconPlayerStopFilled size={13} />} onClick={props.onStop} aria-busy>
            {solveBusy && props.solveProgress !== null ? `Stop · ${Math.round(Math.min(1, Math.max(0, props.solveProgress)) * 100)}%` : 'Stop'}
          </Button>
        ) : (
          <Tooltip label={`${solved ? 'Solve again' : 'Check & solve'}: ${target} (F2)`}>
            <Button variant="light" size="xs" leftSection={solved ? <IconRefresh size={14} /> : <IconPlayerPlayFilled size={13} />} onClick={isTable ? props.onSolveTable : props.onSolve}>
              {solved ? 'Re-solve' : 'Solve'}
            </Button>
          </Tooltip>
        )}
        <Button variant="default" size="xs" leftSection={<IconShare size={14} />} onClick={commands['file.share'].run}>
          Share
        </Button>
      </Group>
    </Group>
  )
}
