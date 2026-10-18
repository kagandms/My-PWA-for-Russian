"""Extract attested OpenCorpora forms; run with pinned dependencies in the audit doc."""
from __future__ import annotations

import hashlib
import json
import logging
import re
from dataclasses import asdict, dataclass
from importlib.metadata import version
from pathlib import Path
from typing import Any

import pymorphy3
from pymorphy3.units import DictionaryAnalyzer

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED_GRAMMEMES = frozenset({'Erro', 'Dist', 'Slng', 'Arch', 'Infr', 'Vulg'})
VERB_CANDIDATE = re.compile(r'[а-яё]+(?:ть|ться|ти|тись|чь|чься)')


@dataclass(frozen=True)
class LexicalTarget:
    lexical_unit_id: str
    target_form: str
    entry_type: str
    sense_ids: tuple[str, ...]


@dataclass(frozen=True)
class VerbRecord:
    lexical_unit_id: str
    sense_ids: tuple[str, ...]
    target_form: str
    verification_status: str
    forms: tuple[str, ...]
    dictionary_paradigm_ids: tuple[int, ...]


@dataclass(frozen=True)
class ExcludedTarget:
    lexical_unit_id: str
    target_form: str
    entry_type: str
    reason: str = 'possible_verb_reading; multiword_or_non_infinitive_keeps_canonical_contract'


def _normalize(text: str) -> str:
    return text.lower().replace('ё', 'е')


def _extract_record(unit: LexicalTarget, morph: pymorphy3.MorphAnalyzer) -> VerbRecord | None:
    target = unit.target_form
    if unit.entry_type != 'lemma':
        return None
    parses = morph.parse(target.lower())
    infinitives = [parse for parse in parses if parse.tag.POS == 'INFN'
                   and _normalize(parse.normal_form) == _normalize(target)]
    if not infinitives and (parses or not VERB_CANDIDATE.fullmatch(target.lower())):
        return None
    surfaces: set[str] = set()
    paradigms: set[int] = set()
    for infinitive in infinitives:
        paradigms.add(infinitive.methods_stack[0][2])
        for form in infinitive.lexeme:
            if (form.tag.POS == 'VERB' and _normalize(form.normal_form) == _normalize(target)
                    and not EXCLUDED_GRAMMEMES.intersection(form.tag.grammemes)):
                surfaces.add(form.word)
    return VerbRecord(unit.lexical_unit_id, unit.sense_ids, target,
                      'verified' if surfaces else 'unavailable', tuple(sorted(surfaces)), tuple(sorted(paradigms)))


def _build_source(morph: pymorphy3.MorphAnalyzer) -> dict[str, Any]:
    dictionary_root = Path(morph.dictionary.path)
    digest = hashlib.sha256()
    for dictionary_file in sorted(dictionary_root.iterdir()):
        if dictionary_file.is_file():
            digest.update(dictionary_file.name.encode())
            digest.update(dictionary_file.read_bytes())
    metadata = morph.dictionary.meta
    return {'name': 'OpenCorpora', 'url': 'https://opencorpora.org/?page=downloads',
            'format_url': 'https://opencorpora.org/?page=export', 'license': 'CC-BY-SA-3.0',
            'license_url': 'https://creativecommons.org/licenses/by-sa/3.0/',
            'revision': metadata['source_revision'], 'format_version': metadata['source_version'],
            'compiled_at': metadata['compiled_at'], 'dictionary_sha256': digest.hexdigest(),
            'distribution': f'pymorphy3-dicts-ru=={version("pymorphy3-dicts-ru")}',
            'extractor': f'pymorphy3=={version("pymorphy3")}; DictionaryAnalyzer only; no predictions',
            'selection': 'exact INFN normal form; same lexeme VERB only; no relations or aspect partners',
            'excluded_grammemes': sorted(EXCLUDED_GRAMMEMES)}


def _write_json(relative_path: str, payload: dict[str, Any]) -> None:
    (ROOT / relative_path).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n')


def _build_artifact(base: dict[str, Any], morph: pymorphy3.MorphAnalyzer) -> dict[str, Any]:
    targets = [LexicalTarget(unit['id'], unit['lemma'] or unit['surface_form'], unit['entry_type'],
                             tuple(sense['sense_id'] for sense in unit['senses'])) for unit in base['lexical_units']]
    records = [_extract_record(target, morph) for target in targets]
    return {'schema_version': 1, 'artifact_type': 'production-verb-forms',
            'data_version': 'production-verbs-v1-oc417150', 'source': _build_source(morph),
            'base_artifact': {'source_sha256': base['source']['sha256'], 'import_batch_id': base['import_batch_id']},
            'records': [asdict(record) for record in records if record is not None]}


def _find_excluded_targets(base: dict[str, Any], morph: pymorphy3.MorphAnalyzer, supported_ids: set[str]) -> list[ExcludedTarget]:
    excluded = []
    for unit in base['lexical_units']:
        target = unit['lemma'] or unit['surface_form']
        if unit['id'] in supported_ids:
            continue
        has_verb_reading = any(parse.tag.POS in {'INFN', 'VERB'}
                               for word in target.lower().split() for parse in morph.parse(word))
        if has_verb_reading:
            excluded.append(ExcludedTarget(unit['id'], target, unit['entry_type']))
    return excluded


def _build_fixture(morph: pymorphy3.MorphAnalyzer, artifact: dict[str, Any]) -> dict[str, Any]:
    fixture_targets = ('читать', 'мыть', 'мыться', 'быть', 'идти', 'взять')
    targets = [LexicalTarget(f'lu:fixture:{target}', target, 'lemma', (f'sense:fixture:{target}',))
               for target in fixture_targets]
    records = [_extract_record(target, morph) for target in targets]
    if any(record is None or record.verification_status != 'verified' for record in records):
        raise ValueError('Required test fixture lacks dictionary-attested forms.')
    return {'fixture_only': True, 'source': artifact['source'], 'data_version': artifact['data_version'],
            'records': [asdict(record) for record in records if record is not None]}


def _main() -> None:
    base = json.loads((ROOT / 'data/vocabulary/lexical-units.v1.json').read_text())
    morph = pymorphy3.MorphAnalyzer(units=[DictionaryAnalyzer()], probability_estimator_cls=None)
    artifact = _build_artifact(base, morph)
    _write_json('data/vocabulary/production-verb-forms.v1.json', artifact)
    supported = [record for record in artifact['records'] if record['verification_status'] == 'verified']
    unsupported = [record for record in artifact['records'] if record['verification_status'] == 'unavailable']
    _write_json('docs/production-verb-coverage.v1.json', {
        'data_version': artifact['data_version'], 'base_units': len(base['lexical_units']),
        'supported_count': len(supported), 'unsupported_candidates_count': len(unsupported),
        'excluded_targets_with_possible_verb_analysis': [asdict(target) for target in _find_excluded_targets(
            base, morph, {record['lexical_unit_id'] for record in artifact['records']})],
        'supported': [{'lexical_unit_id': record['lexical_unit_id'], 'target_form': record['target_form'],
                       'form_count': len(record['forms'])} for record in supported], 'unsupported_candidates': unsupported})
    _write_json('tests/fixtures/production-verb-forms.json', _build_fixture(morph, artifact))
    logging.info('Extracted %s verbs; %s unavailable candidates', len(supported), len(unsupported))


if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    _main()
