import {Button, Card, Divider, Drawer, Image, message, Select, Space, Spin} from "antd";
import React, {useState} from "react";
import {playerActionApi} from "../../../api/onlinPlayerApi.ts";
import {useParams} from "react-router-dom";
import {dstRoles, dstRolesMap} from "../../../utils/dst.js";
import style from "../../DstServerList/index.module.css";
import {useTranslation} from "react-i18next";

export default ({player, levelName, playerList}) => {

    const {t} = useTranslation()
    const {cluster} = useParams()

    const [playerMate, setPlayerMate] = useState()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [pending, setPending] = useState(false)

    async function runAction(action, destination) {
        if (pending) return
        setPending(true)
        try {
            const result = await playerActionApi(cluster, {levelName, kuId: player.kuId, action, destination})
            if (result.code === 200) {
                message.success(t('panel.playerActionConfirmed', {name: player.name}))
            } else if (result.code === 409) {
                message.warning(t('panel.playerGone'))
            } else if (result.code === 504) {
                message.warning(t('panel.playerActionUnconfirmed'))
            } else {
                message.error(t('panel.playerActionFailed', {name: player.name}))
            }
        } catch {
            // Losing the response does not mean that a destructive command failed.
            message.warning(t('panel.playerActionUnconfirmed'))
        } finally {
            setPending(false)
        }
    }

    return (
        <>
            <Button type="primary" size={'small'} onClick={() => setIsModalOpen(true)}>
                {t('panel.action')}
            </Button>
            <Drawer
                closable={{ placement: 'end' }}
                title={(
                    <Space size={'middle'}>
                        <div>
                            <Image preview={false} width={48} src={dstRoles[player.role] || dstRoles.mod}/>
                        </div>
                        <div className={style.icon}>
                            {player.name}
                        </div>
                        <div>
                            <span>KuId:{player.kuId}</span>
                        </div>
                        <div>
                            <span>{t('panel.day')}: {player.day}</span>
                        </div>
                    </Space>
                )}
                open={isModalOpen}
                width={800}
                onClose={() => setIsModalOpen(false)}
                footer={null}
            >
                <Spin spinning={pending}>
                    <Card title={t('panel.playerOperations')}>
                        <Space size={[8, 16]} wrap>
                            <Button color="purple" variant="solid" danger onClick={() => {
                                runAction('kill')
                            }}>{t('panel.killPlayer')}</Button>
                            <Button color="green" variant="solid" onClick={() => {
                                runAction('respawn')
                            }}>{t('panel.respawn')}</Button>
                            <Button color="red" variant="solid" danger onClick={() => {
                                runAction('kick')
                            }}>{t('panel.kick')}</Button>
                        </Space>
                        <Divider/>
                        <Space size={[8, 16]} wrap>
                            <Button type="primary" onClick={() => runAction('despawn')}>{t('panel.despawn')}</Button>
                            <Button type="primary" onClick={() => runAction('health')}>{t('panel.fullHealth')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('hunger')}>{t('panel.fullHunger')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('sanity')}>{t('panel.fullSanity')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('moisture')}>{t('panel.clearMoisture')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('temperature')}>{t('panel.setTemperature25')}</Button>

                            <Button type="primary"
                                    onClick={() => runAction('godOn')}>{t('panel.godModeOn')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('godOff')}>{t('panel.godModeOff')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('resetSkills')}>{t('panel.resetSkillTree')}</Button>
                            <Button type="primary"
                                    onClick={() => runAction('drop')}>{t('panel.dropAllItems')}</Button>
                        </Space>
                    </Card>
                    <br/>
                    <Card title={t('panel.teleportPlayer')}>
                        <Space size={8} wrap>
                            <span>{t('panel.teleportToPlayer')}</span>
                            <Select
                                style={{
                                    width: 300,
                                }}
                                onChange={setPlayerMate}
                                options={playerList.map(player => ({
                                    value: player.kuId,
                                    label: `${dstRolesMap[player.role]}${player.role} + ${player.name}`,
                                }))}
                            />
                            <Button type={'primary'} disabled={!playerMate} onClick={() => {
                                runAction('goto', playerMate)
                            }}>{t('panel.teleport')}</Button>
                        </Space>
                    </Card>
                    <br/>
                    <Card title={t('panel.forestOperations')}>
                        <Space size={[8, 16]} wrap>
                            <Button type={'primary'} onClick={() => runAction('next', 'pigking')}>{t('panel.gotoPigKing')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'dragonfly')}>{t('panel.gotoDragonfly')}</Button>

                            <Button type={'primary'} onClick={() => runAction('next', 'malbatross')}>{t('panel.gotoMalbatross')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'beequeenhivegrown')}>{t('panel.gotoBeeQueen')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'crabking')}>{t('panel.gotoCrabKing')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'klaus_sack')}>{t('panel.gotoKlausSack')}</Button>

                            <Button type={'primary'} onClick={() => runAction('next', 'moonbase')}>{t('panel.gotoMoonBase')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'critterlab')}>{t('panel.gotoCritterLab')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'stagehand')}>{t('panel.gotoStagehand')}</Button>

                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'multiplayer_portal')}>{t('panel.gotoMultiplayerPortal')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'oasislake')}>{t('panel.gotoOasisLake')}</Button>

                            <Button type={'primary'} onClick={() => runAction('next', 'lava_pond')}>{t('panel.gotoLavaPond')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'moon_fissure')}>{t('panel.gotoMoonFissure')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'hermitcrab')}>{t('panel.gotoHermitCrab')}</Button>

                            <Button type={'primary'} onClick={() => runAction('next', 'wormhole')}>{t('panel.gotoWormhole')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'statueglommer')}>{t('panel.gotoStatueGlommer')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'walrus_camp')}>{t('panel.gotoWalrusCamp')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'beequeenhive')}>{t('panel.gotoBeeQueenHive')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'chester_eyebone')}>{t('panel.gotoChesterEyebone')}</Button>

                            <Button type={'primary'} onClick={() => runAction('next', 'lightninggoat')}>{t('panel.gotoLightningGoat')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'beefalo')}>{t('panel.gotoBeefalo')}</Button>

                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'sculpture_bishophead')}>{t('panel.gotoSculptureBishop')}</Button>
                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'sculpture_knighthead')}>{t('panel.gotoSculptureKnight')}</Button>
                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'sculpture_rooknose')}>{t('panel.gotoSculptureRook')}</Button>

                        </Space>
                    </Card>
                    <br/>
                    <Card title={t('panel.caveOperations')}>
                        <Space size={[8, 16]} wrap>
                            <Button type={'primary'} onClick={() => runAction('next', 'toadstool_cap')}>{t('panel.gotoToadstool')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'atrium_gate')}>{t('panel.gotoAtriumGate')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'minotaur')}>{t('panel.gotoMinotaur')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'hutch_fishbowl')}>{t('panel.gotoHutchFishbowl')}</Button>
                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'archive_security_desk')}>{t('panel.gotoArchiveSecurityDesk')}</Button>
                            <Button type={'primary'}
                                    onClick={() => runAction('next', 'ancient_altar_broken')}>{t('panel.gotoAncientAltarBroken')}</Button>
                            <Button type={'primary'} onClick={() => runAction('next', 'ancient_altar')}>{t('panel.gotoAncientAltar')}</Button>
                        </Space>
                    </Card>
                </Spin>
            </Drawer>
        </>
    );
}